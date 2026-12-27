import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  registerResidentIntegration,
  useRoomManagementStore,
} from '@/features/rooms/store/roomManagementStore';
import { residentDemoData } from '../data/residentDemoData';
import {
  residentDocumentInputSchema,
  residentInputSchema,
  residentNoteInputSchema,
  residentSchema,
} from '../schemas/residentSchema';

const ACTOR = 'Property Manager';
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
const makeId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const ok = (data) => ({ ok: true, data });
const fail = (error, issues = []) => ({ ok: false, error, issues });

function parse(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data };
  return {
    error: result.error.issues[0]?.message ?? 'Invalid data.',
    issues: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  };
}

function activity(title, description, type = 'updated', details = {}) {
  return { id: makeId('resident-activity'), title, description, type, at: now(), by: ACTOR, ...details };
}

function normalizeResidentInput(input) {
  return {
    ...input,
    fullName: input.fullName ?? input.name,
    name: undefined,
    mobile: input.mobile ?? input.phone,
    phone: undefined,
    occupationType: input.occupationType ?? (
      input.occupation === 'Professional' || input.occupation === 'Intern' ? 'Employee' : input.occupation
    ),
    occupation: undefined,
    emergencyMobile: input.emergencyMobile ?? input.emergencyContact ?? '',
  };
}

function nextResidentId(sequence) {
  const year = new Date().getFullYear();
  return `RES-${year}-${String(sequence).padStart(4, '0')}`;
}

function activeAllocation(residentId) {
  return useRoomManagementStore.getState().getActiveAllocationForResident(residentId);
}

function syncRoomMirror(residents) {
  useRoomManagementStore.getState().syncResidentRecords?.(residents);
}

export const useResidentStore = create(
  persist(
    (set, get) => {
      const commit = (id, transform) => {
        const existing = get().getResidentById(id);
        if (!existing) return fail('Resident not found.');
        const next = transform(existing);
        const parsed = parse(residentSchema, {
          ...next,
          id: existing.id,
          createdAt: existing.createdAt,
          updatedAt: now(),
        });
        if (parsed.error) return fail(parsed.error, parsed.issues);
        const residents = get().residents.map((resident) => (resident.id === id ? parsed.data : resident));
        set({ residents });
        syncRoomMirror(residents);
        return ok(parsed.data);
      };

      return {
        residents: residentDemoData,
        nextResidentSequence: 37,
        addResident(input) {
          const normalized = normalizeResidentInput(input);
          const parsed = parse(residentInputSchema, {
            ...normalized,
            residentId: normalized.residentId && normalized.residentId !== 'Auto-generated'
              ? normalized.residentId
              : nextResidentId(get().nextResidentSequence ?? 37),
          });
          if (parsed.error) return fail(parsed.error, parsed.issues);
          if (get().residents.some((resident) => resident.mobile === parsed.data.mobile)) {
            return fail('A resident with this phone number already exists.');
          }
          if (parsed.data.email && get().residents.some(
            (resident) => resident.email.toLowerCase() === parsed.data.email.toLowerCase(),
          )) {
            return fail('A resident with this email address already exists.');
          }
          const timestamp = now();
          const resident = residentSchema.parse({
            ...parsed.data,
            id: makeId('resident'),
            notes: [],
            documents: [],
            activities: [activity('Resident profile created', `${parsed.data.fullName} was added to the resident directory.`, 'created')],
            createdAt: timestamp,
            updatedAt: timestamp,
          });
          const residents = [resident, ...get().residents];
          set({ residents, nextResidentSequence: (get().nextResidentSequence ?? 37) + 1 });
          syncRoomMirror(residents);
          return ok(resident);
        },
        updateResident(id, input) {
          const existing = get().getResidentById(id);
          if (!existing) return fail('Resident not found.');
          const parsed = parse(residentInputSchema, normalizeResidentInput({ ...existing, ...input }));
          if (parsed.error) return fail(parsed.error, parsed.issues);
          if (get().residents.some((resident) => resident.id !== id && resident.mobile === parsed.data.mobile)) {
            return fail('A resident with this phone number already exists.');
          }
          if (parsed.data.email && get().residents.some(
            (resident) => resident.id !== id && resident.email.toLowerCase() === parsed.data.email.toLowerCase(),
          )) {
            return fail('A resident with this email address already exists.');
          }
          if (parsed.data.status === 'Inactive' && activeAllocation(id)) {
            return fail('Release the resident’s active bed allocation before marking the resident inactive.');
          }
          return commit(id, (resident) => ({
            ...resident,
            ...parsed.data,
            activities: [
              activity('Resident profile updated', 'Profile and contact information was updated.'),
              ...(resident.activities ?? []),
            ],
          }));
        },
        deleteResident(id) {
          const resident = get().getResidentById(id);
          if (!resident) return fail('Resident not found.');
          const hasAllocationHistory = useRoomManagementStore.getState().getAllocationsForResident(id).length > 0;
          if (hasAllocationHistory) {
            return fail('Residents with bed allocation history cannot be deleted. Mark the resident inactive instead.');
          }
          const residents = get().residents.filter((item) => item.id !== id);
          set({ residents });
          syncRoomMirror(residents);
          return ok(id);
        },
        setResidentStatus(id, status) {
          const existing = get().getResidentById(id);
          if (!existing) return fail('Resident not found.');
          if (!['Enquiry', 'Reserved', 'Active', 'Notice Period', 'Checked Out', 'Inactive', 'Blacklisted'].includes(status)) return fail('Invalid resident status.');
          if (status === 'Inactive' && activeAllocation(id)) {
            return fail('Release the resident’s active bed allocation before marking the resident inactive.');
          }
          if (status === 'Checked Out' && activeAllocation(id)) {
            return fail('Use the checkout action to release the active bed allocation.');
          }
          if (status === 'Enquiry' && activeAllocation(id)) {
            return fail('A resident with an active allocation cannot be changed to an enquiry.');
          }
          if (status === 'Reserved' && activeAllocation(id)) {
            return fail('Use the bed reservation workflow only when the resident has no active allocation.');
          }
          if (status === 'Reserved') {
            const bed = existing.bedId ? useRoomManagementStore.getState().getBedById(existing.bedId) : null;
            if (!bed || bed.status !== 'Reserved') {
              return fail('Reserve an eligible bed before setting the resident to Reserved.');
            }
          }
          if (status === 'Blacklisted' && activeAllocation(id)) {
            return fail('Release the active bed before blacklisting this resident.');
          }
          if (['Active', 'Notice Period'].includes(status) && !activeAllocation(id)) {
            return fail('Assign an available bed before setting this status.');
          }
          return commit(id, (resident) => ({
            ...resident,
            status,
            activities: [
              activity('Resident status changed', `Status changed from ${resident.status} to ${status}.`, 'status'),
              ...(resident.activities ?? []),
            ],
          }));
        },
        addResidentNote(residentId, input) {
          const parsed = parse(residentNoteInputSchema, input);
          if (parsed.error) return fail(parsed.error, parsed.issues);
          const note = {
            ...parsed.data,
            id: makeId('resident-note'),
            createdAt: now(),
            createdBy: ACTOR,
          };
          const result = commit(residentId, (resident) => ({
            ...resident,
            notes: [note, ...(resident.notes ?? [])],
            activities: [
              activity('Resident note added', `${note.category} note was added to the profile.`, 'note'),
              ...(resident.activities ?? []),
            ],
          }));
          return result.ok ? ok(note) : result;
        },
        updateResidentNote(residentId, noteId, input) {
          const resident = get().getResidentById(residentId);
          if (!resident) return fail('Resident not found.');
          const existing = (resident.notes ?? []).find((note) => note.id === noteId);
          if (!existing) return fail('Resident note not found.');
          const parsed = parse(residentNoteInputSchema, { ...existing, ...input });
          if (parsed.error) return fail(parsed.error, parsed.issues);
          return commit(residentId, (item) => ({
            ...item,
            notes: item.notes.map((note) => (note.id === noteId ? { ...note, ...parsed.data } : note)),
            activities: [
              activity('Resident note updated', 'A resident note was updated.', 'note'),
              ...(item.activities ?? []),
            ],
          }));
        },
        removeResidentNote(residentId, noteId) {
          const existing = get().getResidentById(residentId);
          if (!existing) return fail('Resident not found.');
          if (!(existing.notes ?? []).some((note) => note.id === noteId)) return fail('Resident note not found.');
          return commit(residentId, (resident) => ({
            ...resident,
            notes: resident.notes.filter((note) => note.id !== noteId),
            activities: [
              activity('Resident note removed', 'A resident note was removed.', 'note'),
              ...(resident.activities ?? []),
            ],
          }));
        },
        deleteResidentNote(residentId, noteId) {
          return get().removeResidentNote(residentId, noteId);
        },
        addResidentDocument(residentId, input) {
          const parsed = parse(residentDocumentInputSchema, input);
          if (parsed.error) return fail(parsed.error, parsed.issues);
          const document = {
            ...parsed.data,
            id: makeId('resident-document'),
            uploadedAt: today(),
            uploadedBy: ACTOR,
          };
          const result = commit(residentId, (resident) => ({
            ...resident,
            documents: [document, ...(resident.documents ?? [])],
            activities: [
              activity('Resident document added', `${document.name} was added to the profile.`, 'document'),
              ...(resident.activities ?? []),
            ],
          }));
          return result.ok ? ok(document) : result;
        },
        removeResidentDocument(residentId, documentId) {
          const existing = get().getResidentById(residentId);
          if (!existing) return fail('Resident not found.');
          const document = (existing.documents ?? []).find((item) => item.id === documentId);
          if (!document) return fail('Resident document not found.');
          const result = commit(residentId, (resident) => ({
            ...resident,
            documents: resident.documents.filter((item) => item.id !== documentId),
            activities: [
              activity('Resident document removed', `${document.name} was removed.`, 'document'),
              ...(resident.activities ?? []),
            ],
          }));
          return result.ok ? ok(documentId) : result;
        },
        deleteResidentDocument(residentId, documentId) {
          return get().removeResidentDocument(residentId, documentId);
        },
        assignBed(residentIdOrInput, bedId, details = {}) {
          const input = typeof residentIdOrInput === 'object'
            ? residentIdOrInput
            : { residentId: residentIdOrInput, bedId, ...details };
          const resident = get().getResidentById(input.residentId);
          if (!resident) return fail('Resident not found.');
          if (resident.status === 'Blacklisted' || resident.status === 'Inactive') return fail('This resident is not eligible for a new allocation.');
          if (resident.status === 'Reserved' && resident.bedId !== input.bedId) {
            return fail('Activate the resident’s existing reserved bed before assigning a different bed.');
          }
          if (resident.status === 'Reserved' && resident.bedId === input.bedId) {
            const releasedReservation = useRoomManagementStore.getState().updateBedStatus(input.bedId, 'Available');
            if (!releasedReservation.ok) return releasedReservation;
          }
          const result = useRoomManagementStore.getState().assignBed(input.bedId, {
            ...input,
            residentName: resident.fullName,
            residentPhone: resident.mobile,
          });
          if (result.ok) {
            commit(resident.id, (item) => ({
              ...item,
              status: 'Active',
              propertyId: result.data.propertyId,
              buildingId: result.data.buildingId,
              floorId: result.data.floorId,
              roomId: result.data.roomId,
              bedId: result.data.bedId,
              checkInDate: result.data.allocationDate ?? result.data.startDate,
              monthlyRent: result.data.monthlyRent,
              securityDeposit: result.data.securityDeposit,
              activities: [
                activity('Bed assigned', `Assigned bed ${result.data.bedId}.`, 'assigned', {
                  residentId: resident.id,
                  propertyId: result.data.propertyId,
                  roomId: result.data.roomId,
                  bedId: result.data.bedId,
                  previousValue: '',
                  newValue: result.data.bedId,
                }),
                ...(item.activities ?? []),
              ],
            }));
          }
          return result;
        },
        changeBed(residentIdOrInput, bedId, details = {}) {
          const input = typeof residentIdOrInput === 'object'
            ? residentIdOrInput
            : { residentId: residentIdOrInput, bedId, ...details };
          const resident = get().getResidentById(input.residentId);
          if (!resident) return fail('Resident not found.');
          if (!['Active', 'Notice Period'].includes(resident.status)) return fail('Only staying residents can be moved to another bed.');
          const rooms = useRoomManagementStore.getState();
          const current = activeAllocation(resident.id);
          if (!current) return fail('Resident has no active bed allocation.');
          if (current.bedId === input.bedId) return fail('The resident is already assigned to this bed.');
          if (rooms.getBedAvailability(input.bedId) !== 'Available') {
            return fail('The selected bed is not available.');
          }
          const effectiveDate = input.changeDate ?? input.allocationDate ?? today();
          const released = rooms.releaseBed(current.bedId, effectiveDate);
          if (!released.ok) return released;
          const assigned = rooms.assignBed(input.bedId, {
            ...input,
            allocationDate: effectiveDate,
            startDate: effectiveDate,
            residentName: resident.fullName,
            residentPhone: resident.mobile,
          });
          if (!assigned.ok) {
            rooms.assignBed(current.bedId, {
              residentId: resident.id,
              residentName: resident.fullName,
              residentPhone: resident.mobile,
              allocationDate: current.startDate,
              startDate: current.startDate,
              expectedVacatingDate: current.expectedVacatingDate,
              monthlyRent: current.monthlyRent,
              securityDeposit: current.securityDeposit,
              notes: current.notes,
            });
            return assigned;
          }
          commit(resident.id, (item) => ({
            ...item,
            propertyId: assigned.data.propertyId,
            buildingId: assigned.data.buildingId,
            floorId: assigned.data.floorId,
            roomId: assigned.data.roomId,
            bedId: assigned.data.bedId,
            checkInDate: assigned.data.allocationDate,
            activities: [
              activity('Bed changed', `Moved from bed ${current.bedId} to bed ${input.bedId}.`, 'changed-bed', {
                residentId: resident.id,
                propertyId: assigned.data.propertyId,
                roomId: assigned.data.roomId,
                bedId: assigned.data.bedId,
                previousValue: current.bedId,
                newValue: assigned.data.bedId,
                notes: input.reason ?? '',
              }),
              ...(item.activities ?? []),
            ],
          }));
          return ok({ previous: released.data, current: assigned.data });
        },
        releaseBed(residentIdOrInput, date) {
          const input = typeof residentIdOrInput === 'object'
            ? residentIdOrInput
            : { residentId: residentIdOrInput, releaseDate: date };
          const resident = get().getResidentById(input.residentId);
          if (!resident) return fail('Resident not found.');
          const current = activeAllocation(resident.id);
          if (!current) return fail('Resident has no active bed allocation.');
          const result = useRoomManagementStore.getState().releaseBed(
            current.bedId,
            input.releaseDate ?? input.endDate ?? today(),
          );
          if (result.ok) {
            commit(resident.id, (item) => ({
              ...item,
              status: 'Checked Out',
              propertyId: '',
              buildingId: '',
              floorId: '',
              roomId: '',
              bedId: '',
              activities: [
                activity('Bed released', `Released bed ${current.bedId}.`, 'released', {
                  residentId: resident.id,
                  propertyId: current.propertyId,
                  roomId: current.roomId,
                  bedId: current.bedId,
                  previousValue: 'Occupied',
                  newValue: 'Available',
                }),
                ...(item.activities ?? []),
              ],
            }));
          }
          return result;
        },
        getResidentById(id) {
          return get().residents.find((resident) => resident.id === id) ?? null;
        },
        getActiveAllocation(residentId) {
          return activeAllocation(residentId);
        },
        reserveBed(residentId, bedId, details = {}) {
          const resident = get().getResidentById(residentId);
          if (!resident) return fail('Resident not found.');
          if (resident.status === 'Blacklisted') return fail('Blacklisted residents cannot reserve a bed.');
          if (activeAllocation(residentId)) return fail('Resident already has an active allocation.');
          const bed = useRoomManagementStore.getState().getBedById(bedId);
          if (!bed || bed.status !== 'Available') return fail('Only an available bed can be reserved.');
          const result = useRoomManagementStore.getState().reserveBed(bedId);
          if (!result.ok) return result;
          return commit(residentId, (item) => ({
            ...item,
            status: 'Reserved',
            propertyId: bed.propertyId,
            buildingId: bed.buildingId,
            floorId: bed.floorId,
            roomId: bed.roomId,
            bedId: bed.id,
            monthlyRent: details.monthlyRent ?? bed.monthlyRent,
            securityDeposit: details.securityDeposit ?? bed.securityDeposit,
            activities: [
              activity('Bed reserved', `Reserved bed ${bed.id}.`, 'assigned'),
              ...(item.activities ?? []),
            ],
          }));
        },
        addResidentActivity(residentId, input) {
          return commit(residentId, (resident) => ({
            ...resident,
            activities: [activity(input.title, input.description, input.type ?? 'updated'), ...(resident.activities ?? [])],
          }));
        },
        refresh() {
          set({ residents: [...get().residents] });
          return ok(get().residents);
        },
        getResidentAssignment(residentId) {
          const allocation = activeAllocation(residentId);
          if (!allocation) return null;
          return {
            allocation,
            bed: useRoomManagementStore.getState().getBedById(allocation.bedId),
            room: useRoomManagementStore.getState().getRoomById(allocation.roomId),
            property: useRoomManagementStore.getState().getPropertyHierarchy(allocation.propertyId),
          };
        },
        resetResidentData() {
          set({ residents: residentDemoData });
          syncRoomMirror(residentDemoData);
          return ok(residentDemoData);
        },
      };
    },
    {
      name: 'pg-hostel:residents-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ residents: state.residents, nextResidentSequence: state.nextResidentSequence }),
      version: 1,
    },
  ),
);

registerResidentIntegration({
  listResidents: () => useResidentStore.getState().residents,
  getResidentById: (id) => useResidentStore.getState().getResidentById(id),
  addResident: (input) => useResidentStore.getState().addResident(input),
  updateResident: (id, input) => useResidentStore.getState().updateResident(id, input),
  deleteResident: (id) => useResidentStore.getState().deleteResident(id),
});

syncRoomMirror(useResidentStore.getState().residents);

export const residentStore = useResidentStore;
export default useResidentStore;
