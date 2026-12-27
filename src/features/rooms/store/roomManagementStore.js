import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { usePropertyStore } from '@/features/properties/store/propertyStore';
import { propertyIds, roomDemoData } from '../data/roomDemoData';
import {
  allocationInputSchema,
  allocationSchema,
  bedInputSchema,
  bedSchema,
  buildingInputSchema,
  buildingSchema,
  floorInputSchema,
  floorSchema,
  roomInputSchema,
  roomSchema,
} from '../schemas/roomSchema';
import {
  deriveBuilding,
  deriveFloor,
  deriveProperty,
  deriveRoom,
  getBedAvailability,
  getBedById,
  getPropertyHierarchy,
  getRoomById,
  getRoomOccupancy,
  getRoomsForProperty,
} from '../utils/roomUtils';

const PERSISTED_COLLECTIONS = ['buildings', 'floors', 'rooms', 'beds', 'residents', 'allocations'];
const PERSISTED_ROOM_COLLECTIONS = PERSISTED_COLLECTIONS.filter((collection) => collection !== 'residents');
let residentIntegration = null;
const now = () => new Date().toISOString();
const makeId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const ok = (data) => ({ ok: true, data });
const fail = (error, issues = []) => ({ ok: false, error, issues });

function parse(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data };
  return {
    error: result.error.issues[0]?.message ?? 'Invalid data.',
    issues: result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    })),
  };
}

function findById(state, collection, id) {
  return state[collection].find((item) => item.id === id);
}

function residentRecords(state) {
  return residentIntegration?.listResidents?.() ?? state.residents;
}

function residentById(state, id) {
  return residentIntegration?.getResidentById?.(id) ?? findById(state, 'residents', id) ?? null;
}

export function registerResidentIntegration(integration) {
  residentIntegration = integration;
  return () => {
    if (residentIntegration === integration) residentIntegration = null;
  };
}

function collectionIds(state) {
  return PERSISTED_COLLECTIONS.reduce((ids, collection) => {
    ids[collection] = new Set(state[collection].map((item) => item.id));
    return ids;
  }, {});
}

function validHierarchy(state, entity, type) {
  const ids = collectionIds(state);
  if (!usePropertyStore.getState().properties.some((property) => property.id === entity.propertyId)) return 'Property not found.';
  if (type === 'building') return null;
  if (!ids.buildings.has(entity.buildingId)) return 'Building not found.';
  const building = findById(state, 'buildings', entity.buildingId);
  if (building.propertyId !== entity.propertyId) return 'Building does not belong to the selected property.';
  if (type === 'floor') return null;
  if (!ids.floors.has(entity.floorId)) return 'Floor not found.';
  const floor = findById(state, 'floors', entity.floorId);
  if (floor.propertyId !== entity.propertyId || floor.buildingId !== entity.buildingId) {
    return 'Floor does not belong to the selected property and building.';
  }
  if (type === 'room') return null;
  if (!ids.rooms.has(entity.roomId)) return 'Room not found.';
  const room = findById(state, 'rooms', entity.roomId);
  if (
    room.propertyId !== entity.propertyId ||
    room.buildingId !== entity.buildingId ||
    room.floorId !== entity.floorId
  ) {
    return 'Room does not belong to the selected hierarchy.';
  }
  return null;
}

function uniqueValue(state, collection, fields, input, ignoreId) {
  return state[collection].some((item) => {
    if (item.id === ignoreId) return false;
    return fields.every((field) => String(item[field]).toLowerCase() === String(input[field]).toLowerCase());
  });
}

function linkedDimensionsFromBed(state, bed) {
  return {
    propertyId: bed.propertyId,
    buildingId: bed.buildingId,
    floorId: bed.floorId,
    roomId: bed.roomId,
    bedId: bed.id,
  };
}

function createStoreActions(set, get) {
  const stateData = () => {
    const state = get();
    return PERSISTED_COLLECTIONS.reduce((domain, collection) => {
      domain[collection] = collection === 'residents' ? residentRecords(state) : state[collection];
      return domain;
    }, {});
  };

  const replace = (collection, id, record) => {
    set({ [collection]: get()[collection].map((item) => (item.id === id ? record : item)) });
  };

  const add = (collection, schema, prefix, input, validate) => {
    const parsed = parse(schema, input);
    if (parsed.error) return fail(parsed.error, parsed.issues);
    const error = validate?.(get(), parsed.data);
    if (error) return fail(error);
    const timestamp = now();
    const record = { ...parsed.data, id: makeId(prefix), createdAt: timestamp, updatedAt: timestamp };
    set({ [collection]: [...get()[collection], record] });
    return ok(record);
  };

  const update = (collection, schema, id, input, validate) => {
    const existing = findById(get(), collection, id);
    if (!existing) return fail(`${collection === 'allocations' ? 'Allocation' : collection.slice(0, -1)} not found.`);
    const parsed = parse(schema, { ...existing, ...input, id, updatedAt: now() });
    if (parsed.error) return fail(parsed.error, parsed.issues);
    const error = validate?.(get(), parsed.data, existing);
    if (error) return fail(error);
    replace(collection, id, parsed.data);
    return ok(parsed.data);
  };

  return {
    ...roomDemoData,
    addBuilding(input) {
      return add('buildings', buildingInputSchema, 'building', input, (state, data) => {
        if (!usePropertyStore.getState().properties.some((property) => property.id === data.propertyId)) return 'Property not found.';
        if (uniqueValue(state, 'buildings', ['code'], data)) {
          return 'A building with this code already exists.';
        }
        return null;
      });
    },
    updateBuilding(id, input) {
      return update('buildings', buildingSchema, id, input, (state, data, existing) => {
        if (data.propertyId !== existing.propertyId) return 'A building cannot be moved to another property.';
        if (uniqueValue(state, 'buildings', ['code'], data, id)) {
          return 'A building with this code already exists.';
        }
        if (data.status !== 'Active' && state.allocations.some((allocation) =>
          allocation.buildingId === id && allocation.status === 'Active'
        )) {
          return 'A building with active allocations cannot be deactivated.';
        }
        return null;
      });
    },
    deleteBuilding(id) {
      if (!findById(get(), 'buildings', id)) return fail('Building not found.');
      if (get().floors.some((floor) => floor.buildingId === id)) {
        return fail('Delete or move all floors before deleting this building.');
      }
      set({ buildings: get().buildings.filter((item) => item.id !== id) });
      return ok(id);
    },

    addFloor(input) {
      return add('floors', floorInputSchema, 'floor', input, (state, data) => {
        const error = validHierarchy(state, data, 'floor');
        if (error) return error;
        if (uniqueValue(state, 'floors', ['buildingId', 'number'], data)) {
          return 'This floor number already exists in the building.';
        }
        return findById(state, 'buildings', data.buildingId).status === 'Active'
          ? null
          : 'Floors can only be added to an active building.';
      });
    },
    updateFloor(id, input) {
      return update('floors', floorSchema, id, input, (state, data, existing) => {
        if (data.propertyId !== existing.propertyId || data.buildingId !== existing.buildingId) {
          return 'A floor cannot be moved to another building.';
        }
        const error = validHierarchy(state, data, 'floor');
        if (error) return error;
        if (uniqueValue(state, 'floors', ['buildingId', 'number'], data, id)) {
          return 'This floor number already exists in the building.';
        }
        if (data.status !== 'Active' && state.allocations.some((allocation) =>
          allocation.floorId === id && allocation.status === 'Active'
        )) {
          return 'A floor with active allocations cannot be deactivated.';
        }
        return null;
      });
    },
    deleteFloor(id) {
      if (!findById(get(), 'floors', id)) return fail('Floor not found.');
      if (get().rooms.some((room) => room.floorId === id)) {
        return fail('Delete or move all rooms before deleting this floor.');
      }
      set({ floors: get().floors.filter((item) => item.id !== id) });
      return ok(id);
    },

    addRoom(input) {
      return add('rooms', roomInputSchema, 'room', input, (state, data) => {
        const error = validHierarchy(state, data, 'room');
        if (error) return error;
        if (uniqueValue(state, 'rooms', ['floorId', 'number'], data)) {
          return 'This room number already exists on the floor.';
        }
        if (uniqueValue(state, 'rooms', ['code'], data)) return 'This room code already exists.';
        if (findById(state, 'floors', data.floorId).status !== 'Active') return 'Rooms can only be added to an active floor.';
        if (findById(state, 'buildings', data.buildingId).status !== 'Active') return 'Rooms can only be added to an active building.';
        return null;
      });
    },
    updateRoom(id, input) {
      return update('rooms', roomSchema, id, input, (state, data, existing) => {
        if (
          data.propertyId !== existing.propertyId ||
          data.buildingId !== existing.buildingId ||
          data.floorId !== existing.floorId
        ) {
          return 'A room cannot be moved to another floor.';
        }
        const error = validHierarchy(state, data, 'room');
        if (error) return error;
        if (uniqueValue(state, 'rooms', ['floorId', 'number'], data, id)) {
          return 'This room number already exists on the floor.';
        }
        if (uniqueValue(state, 'rooms', ['code'], data, id)) return 'This room code already exists.';
        const bedCount = state.beds.filter((bed) => bed.roomId === id && bed.status !== 'Inactive').length;
        if (data.bedCapacity < bedCount) return `Bed capacity cannot be less than the current ${bedCount} active beds.`;
        if (data.status !== 'Active' && state.allocations.some((allocation) =>
          allocation.roomId === id && allocation.status === 'Active'
        )) {
          return 'A room with active allocations cannot be deactivated.';
        }
        return null;
      });
    },
    deleteRoom(id) {
      if (!findById(get(), 'rooms', id)) return fail('Room not found.');
      if (get().beds.some((bed) => bed.roomId === id)) {
        return fail('Delete all beds before deleting this room.');
      }
      set({ rooms: get().rooms.filter((item) => item.id !== id) });
      return ok(id);
    },

    addBed(input) {
      return add('beds', bedInputSchema, 'bed', input, (state, data) => {
        const error = validHierarchy(state, data, 'bed');
        if (error) return error;
        if (uniqueValue(state, 'beds', ['roomId', 'number'], data)) {
          return 'This bed number already exists in the room.';
        }
        if (uniqueValue(state, 'beds', ['code'], data)) return 'This bed code already exists.';
        const room = findById(state, 'rooms', data.roomId);
        if (room.status !== 'Active') return 'Beds can only be added to an active room.';
        const building = findById(state, 'buildings', room.buildingId);
        const floor = findById(state, 'floors', room.floorId);
        if (building?.status !== 'Active' || floor?.status !== 'Active') return 'Beds can only be added below an active building and floor.';
        if (data.status !== 'Inactive' && state.beds.filter((bed) => bed.roomId === room.id && bed.status !== 'Inactive').length >= room.bedCapacity) {
          return 'Active bed count cannot exceed room capacity.';
        }
        return null;
      });
    },
    updateBed(id, input) {
      return update('beds', bedSchema, id, input, (state, data, existing) => {
        const dimensions = linkedDimensionsFromBed(state, existing);
        if (['propertyId', 'buildingId', 'floorId', 'roomId'].some((field) => data[field] !== dimensions[field])) {
          return 'A bed cannot be moved to another room.';
        }
        const error = validHierarchy(state, data, 'bed');
        if (error) return error;
        if (uniqueValue(state, 'beds', ['roomId', 'number'], data, id)) {
          return 'This bed number already exists in the room.';
        }
        if (uniqueValue(state, 'beds', ['code'], data, id)) return 'This bed code already exists.';
        if (data.status !== 'Available' && state.allocations.some((allocation) =>
          allocation.bedId === id && allocation.status === 'Active'
        )) {
          return 'An occupied bed cannot be deactivated or placed under maintenance.';
        }
        const room = findById(state, 'rooms', data.roomId);
        const otherActiveBeds = state.beds.filter((bed) => bed.roomId === data.roomId && bed.id !== id && bed.status !== 'Inactive').length;
        if (data.status !== 'Inactive' && otherActiveBeds >= room.bedCapacity) {
          return 'Active bed count cannot exceed room capacity.';
        }
        return null;
      });
    },
    deleteBed(id) {
      if (!findById(get(), 'beds', id)) return fail('Bed not found.');
      if (get().allocations.some((allocation) => allocation.bedId === id)) {
        return fail('Delete the bed allocation history before deleting this bed.');
      }
      set({ beds: get().beds.filter((item) => item.id !== id) });
      return ok(id);
    },

    addResident(input) {
      if (residentIntegration?.addResident) return residentIntegration.addResident(input);
      return fail('Resident store is unavailable. Import the residents feature before managing residents.');
    },
    updateResident(id, input) {
      if (residentIntegration?.updateResident) return residentIntegration.updateResident(id, input);
      return fail('Resident store is unavailable. Import the residents feature before managing residents.');
    },
    deleteResident(id) {
      if (residentIntegration?.deleteResident) return residentIntegration.deleteResident(id);
      return fail('Resident store is unavailable. Import the residents feature before managing residents.');
    },
    syncResidentRecords(residents) {
      const next = Array.isArray(residents) ? residents : [];
      set({ residents: next });
      return ok(next);
    },

    allocateBed(bedIdOrInput, details = {}) {
      const input = typeof bedIdOrInput === 'string'
        ? { ...details, bedId: bedIdOrInput }
        : (bedIdOrInput ?? {});
      const bed = findById(get(), 'beds', input.bedId);
      if (!bed) return fail('Bed not found.');
      const resident = residentById(get(), input.residentId);
      if (!resident) return fail('Resident not found.');
      if (['Blacklisted', 'Inactive'].includes(resident.status)) return fail('This resident is not eligible for a new allocation.');
      if (bed.status !== 'Available') return fail('This bed is not available for allocation.');
      if (get().allocations.some((allocation) => allocation.bedId === bed.id && allocation.status === 'Active')) {
        return fail('This bed is already occupied.');
      }
      if (get().allocations.some((allocation) => allocation.residentId === resident.id && allocation.status === 'Active')) {
        return fail('This resident already has an active allocation.');
      }
      const property = usePropertyStore.getState().getPropertyById(bed.propertyId);
      if (!property || property.status !== 'Active') return fail('New allocations require an active property.');
      const building = findById(get(), 'buildings', bed.buildingId);
      const floor = findById(get(), 'floors', bed.floorId);
      const room = findById(get(), 'rooms', bed.roomId);
      if (building?.status !== 'Active') return fail('New allocations require an active building.');
      if (floor?.status !== 'Active' || room?.status !== 'Active') return fail('New allocations require an active floor and room.');
      const result = add(
        'allocations',
        allocationInputSchema,
        'allocation',
        {
          ...linkedDimensionsFromBed(get(), bed),
          startDate: input.startDate ?? input.allocationDate ?? now().slice(0, 10),
          endDate: '',
          allocationDate: input.allocationDate ?? input.startDate ?? now().slice(0, 10),
          expectedVacatingDate: input.expectedVacatingDate ?? '',
          releasedDate: '',
          status: 'Active',
          monthlyRent: input.monthlyRent ?? bed.monthlyRent ?? findById(get(), 'rooms', bed.roomId)?.monthlyRent ?? 0,
          securityDeposit: input.securityDeposit ?? 0,
          notes: input.notes ?? '',
          residentName: input.residentName ?? resident.fullName ?? resident.name,
          residentPhone: input.residentPhone ?? resident.mobile ?? resident.phone,
          residentId: resident.id,
        },
        (state, data) => validHierarchy(state, data, 'bed'),
      );
      if (result.ok) {
        replace('beds', bed.id, { ...bed, status: 'Occupied', updatedAt: now() });
        usePropertyStore.getState().applyRoomOccupancyDelta(bed.propertyId, 1);
      }
      return result;
    },
    updateAllocation(id, input) {
      return update('allocations', allocationSchema, id, input, (state, data, existing) => {
        if (
          data.propertyId !== existing.propertyId ||
          data.buildingId !== existing.buildingId ||
          data.floorId !== existing.floorId ||
          data.roomId !== existing.roomId ||
          data.bedId !== existing.bedId ||
          data.residentId !== existing.residentId
        ) {
          return 'Use a new allocation to change its bed or resident.';
        }
        return validHierarchy(state, data, 'bed');
      });
    },
    endAllocation(id, endDate = now().slice(0, 10)) {
      const allocation = findById(get(), 'allocations', id);
      if (!allocation) return fail('Allocation not found.');
      if (allocation.status !== 'Active') return fail('Only an active allocation can be ended.');
      if (endDate < allocation.startDate) return fail('End date cannot be before the start date.');
      const result = update('allocations', allocationSchema, id, {
        status: 'Completed',
        endDate,
        releasedDate: endDate,
      });
      if (result.ok) {
        const bed = findById(get(), 'beds', allocation.bedId);
        if (bed) replace('beds', bed.id, { ...bed, status: 'Available', updatedAt: now() });
        usePropertyStore.getState().applyRoomOccupancyDelta(allocation.propertyId, -1);
      }
      return result;
    },
    deallocateBed(bedId, endDate) {
      const allocation = get().allocations.find((item) => item.bedId === bedId && item.status === 'Active');
      if (!allocation) return fail('No active allocation exists for this bed.');
      return get().endAllocation(allocation.id, endDate);
    },
    deleteAllocation(id) {
      const allocation = findById(get(), 'allocations', id);
      if (!allocation) return fail('Allocation not found.');
      if (allocation.status === 'Active') return fail('End an active allocation before deleting its history.');
      set({ allocations: get().allocations.filter((item) => item.id !== id) });
      return ok(id);
    },
    assignBed(bedId, details) {
      return get().allocateBed(bedId, details);
    },
    releaseBed(bedId, endDate) {
      return get().deallocateBed(bedId, endDate);
    },
    setBedStatus(id, status) {
      if (!['Available', 'Reserved', 'Maintenance', 'Inactive'].includes(status)) {
        return fail('Invalid bed status.');
      }
      return update('beds', bedSchema, id, { status });
    },
    reserveBed(id) {
      const bed = findById(get(), 'beds', id);
      if (!bed) return fail('Bed not found.');
      return get().setBedStatus(id, bed.status === 'Reserved' ? 'Available' : 'Reserved');
    },
    markBedMaintenance(id) {
      return get().setBedStatus(id, 'Maintenance');
    },
    markBedForMaintenance(id) {
      return get().markBedMaintenance(id);
    },
    updateBedStatus(id, status) {
      return get().setBedStatus(id, status);
    },

    getPropertyHierarchy(propertyId) {
      return getPropertyHierarchy(stateData(), propertyId);
    },
    getBuildingById(id) {
      const building = findById(get(), 'buildings', id);
      return building ? deriveBuilding(building, stateData()) : null;
    },
    getFloorById(id) {
      const floor = findById(get(), 'floors', id);
      return floor ? deriveFloor(floor, stateData()) : null;
    },
    getRoomById(id) {
      return getRoomById(stateData(), id);
    },
    getBedById(id) {
      return getBedById(stateData(), id);
    },
    getResidentById(id) {
      return residentById(get(), id);
    },
    getResidents() {
      return residentRecords(get());
    },
    getActiveAllocationForResident(residentId) {
      return get().allocations.find(
        (allocation) => allocation.residentId === residentId && allocation.status === 'Active',
      ) ?? null;
    },
    getAllocationsForResident(residentId) {
      return get().allocations.filter((allocation) => allocation.residentId === residentId);
    },
    getRoomsForProperty(propertyId) {
      return getRoomsForProperty(stateData(), propertyId);
    },
    getRoomOccupancy(id) {
      return getRoomOccupancy(stateData(), id);
    },
    getBedAvailability(id) {
      return getBedAvailability(stateData(), id);
    },
    deriveProperty(propertyId) {
      return deriveProperty(propertyId, stateData());
    },
    resetRoomData() {
      set(roomDemoData);
      return ok(roomDemoData);
    },
  };
}

export const useRoomManagementStore = create(
  persist(createStoreActions, {
    name: 'pg-hostel:room-management-store',
    storage: createJSONStorage(() => localStorage),
    partialize: (state) => Object.fromEntries(
      PERSISTED_ROOM_COLLECTIONS.map((collection) => [collection, state[collection]]),
    ),
    version: 2,
    migrate: (persisted) => {
      if (!persisted || typeof persisted !== 'object') return persisted;
      const { residents: ignoredResidents, ...roomRecords } = persisted;
      return roomRecords;
    },
    merge: (persisted, current) => ({ ...current, ...(persisted ?? {}), residents: current.residents }),
  }),
);

export const roomManagementStore = useRoomManagementStore;
export default useRoomManagementStore;
