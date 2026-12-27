const value = (record, id) => record.find((item) => item.id === id);

export function activeAllocationForBed(allocations, bedId) {
  return allocations.find((allocation) => allocation.bedId === bedId && allocation.status === 'Active');
}

export function deriveBed(bed, allocations = [], residents = []) {
  const allocation = activeAllocationForBed(allocations, bed.id);
  const resident = allocation ? value(residents, allocation.residentId) : null;
  const derivedAllocation = allocation ? {
    ...allocation,
    residentName: allocation.residentName ?? resident?.name,
    residentPhone: allocation.residentPhone ?? resident?.phone,
    allocationDate: allocation.allocationDate ?? allocation.startDate,
    expectedVacatingDate: allocation.expectedVacatingDate ?? allocation.endDate,
  } : null;
  return {
    ...bed,
    baseStatus: bed.status,
    occupancyStatus: allocation ? 'Occupied' : bed.status,
    status: allocation ? 'Occupied' : bed.status,
    isOccupied: Boolean(allocation),
    isAvailable: bed.status === 'Available' && !allocation,
    allocation: derivedAllocation,
    history: allocations
      .filter((item) => item.bedId === bed.id && item.status !== 'Active')
      .map((item) => ({
        ...item,
        residentName: item.residentName ?? value(residents, item.residentId)?.name,
        allocationDate: item.allocationDate ?? item.startDate,
        releasedDate: item.releasedDate ?? item.endDate,
      })),
    resident,
  };
}

export function deriveRoom(room, { beds = [], allocations = [], residents = [], floors = [] } = {}) {
  const roomBeds = beds
    .filter((bed) => bed.roomId === room.id)
    .map((bed) => deriveBed(bed, allocations, residents));
  const occupiedBeds = roomBeds.filter((bed) => bed.isOccupied).length;
  const availableBeds = roomBeds.filter((bed) => bed.isAvailable).length;
  const blockedBeds = roomBeds.length - occupiedBeds - availableBeds;
  const occupancyStatus = room.status !== 'Active'
    ? room.status
    : occupiedBeds === roomBeds.length && roomBeds.length > 0
      ? 'Occupied'
      : occupiedBeds > 0
        ? 'Partially Occupied'
        : 'Available';
  return {
    ...room,
    floor: value(floors, room.floorId) ?? null,
    beds: roomBeds,
    totalBeds: roomBeds.length,
    occupiedBeds,
    availableBeds,
    blockedBeds,
    occupancyRate: roomBeds.length ? (occupiedBeds / roomBeds.length) * 100 : 0,
    occupancyStatus,
  };
}

export function deriveFloor(floor, domain = {}) {
  const rooms = (domain.rooms ?? [])
    .filter((room) => room.floorId === floor.id)
    .map((room) => deriveRoom(room, domain));
  return summarizeContainer({ ...floor, rooms }, rooms);
}

export function deriveBuilding(building, domain = {}) {
  const floors = (domain.floors ?? [])
    .filter((floor) => floor.buildingId === building.id)
    .map((floor) => deriveFloor(floor, domain));
  const rooms = floors.flatMap((floor) => floor.rooms);
  return summarizeContainer({ ...building, floors, rooms }, rooms);
}

export function deriveProperty(propertyId, domain = {}) {
  const buildings = (domain.buildings ?? [])
    .filter((building) => building.propertyId === propertyId)
    .map((building) => deriveBuilding(building, domain));
  const rooms = buildings.flatMap((building) => building.rooms);
  return summarizeContainer({ propertyId, buildings, rooms }, rooms);
}

function summarizeContainer(container, rooms) {
  const totalBeds = rooms.reduce((sum, room) => sum + room.totalBeds, 0);
  const occupiedBeds = rooms.reduce((sum, room) => sum + room.occupiedBeds, 0);
  const availableBeds = rooms.reduce((sum, room) => sum + room.availableBeds, 0);
  return {
    ...container,
    totalRooms: rooms.length,
    totalBeds,
    occupiedBeds,
    availableBeds,
    blockedBeds: Math.max(0, totalBeds - occupiedBeds - availableBeds),
    occupancyRate: totalBeds ? (occupiedBeds / totalBeds) * 100 : 0,
  };
}

export function getRoomById(domain, roomId) {
  const room = value(domain.rooms ?? [], roomId);
  return room ? deriveRoom(room, domain) : null;
}

export function getBedById(domain, bedId) {
  const bed = value(domain.beds ?? [], bedId);
  return bed ? deriveBed(bed, domain.allocations ?? [], domain.residents ?? []) : null;
}

export function getPropertyHierarchy(domain, propertyId) {
  return deriveProperty(propertyId, domain);
}

export function getRoomsForProperty(domain, propertyId) {
  return (domain.rooms ?? [])
    .filter((room) => room.propertyId === propertyId)
    .map((room) => deriveRoom(room, domain));
}

export function getBedAvailability(domain, bedId) {
  const bed = getBedById(domain, bedId);
  return bed?.occupancyStatus ?? null;
}

export function getRoomOccupancy(domain, roomId) {
  const room = getRoomById(domain, roomId);
  return room ? {
    totalBeds: room.totalBeds,
    occupiedBeds: room.occupiedBeds,
    availableBeds: room.availableBeds,
    blockedBeds: room.blockedBeds,
    occupancyRate: room.occupancyRate,
  } : null;
}
