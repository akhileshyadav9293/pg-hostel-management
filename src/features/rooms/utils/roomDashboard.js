export function summarizeBeds(beds) {
  const summary = {
    total: beds.length,
    occupied: 0,
    available: 0,
    reserved: 0,
    maintenance: 0,
    inactive: 0,
  };
  beds.forEach((bed) => {
    const key = {
      Occupied: 'occupied',
      Available: 'available',
      Reserved: 'reserved',
      Maintenance: 'maintenance',
      Inactive: 'inactive',
    }[bed.status];
    if (key) summary[key] += 1;
  });
  return summary;
}

export function scopedCollections(domain, propertyId = 'all', buildingId = 'all') {
  const buildings = domain.buildings.filter((building) =>
    (propertyId === 'all' || building.propertyId === propertyId) &&
    (buildingId === 'all' || building.id === buildingId),
  );
  const buildingIds = new Set(buildings.map((building) => building.id));
  const floors = domain.floors.filter((floor) => buildingIds.has(floor.buildingId));
  const floorIds = new Set(floors.map((floor) => floor.id));
  const rooms = domain.rooms.filter((room) => floorIds.has(room.floorId));
  const roomIds = new Set(rooms.map((room) => room.id));
  const beds = domain.beds.filter((bed) => roomIds.has(bed.roomId));
  const bedIds = new Set(beds.map((bed) => bed.id));
  return {
    buildings,
    floors,
    rooms,
    beds,
    allocations: domain.allocations.filter((allocation) => bedIds.has(allocation.bedId)),
  };
}

export function groupFloors(floors, rooms) {
  return floors.map((floor) => {
    const scopedRooms = rooms.filter((room) => room.floorId === floor.id);
    const beds = scopedRooms.flatMap((room) => room.beds ?? []);
    const occupied = beds.filter((bed) => bed.status === 'Occupied').length;
    return { ...floor, totalRooms: scopedRooms.length, totalBeds: beds.length, occupied, occupancyRate: beds.length ? occupied / beds.length * 100 : 0 };
  });
}

export function nextCode(prefix, records, field = 'code') {
  const highest = records.reduce((max, record) => {
    const match = String(record[field] ?? '').match(/(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `${prefix}-${String(highest + 1).padStart(3, '0')}`;
}
