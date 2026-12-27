import { propertyDemoData } from '@/features/properties/data/propertyDemoData';

export const ROOM_TYPES = ['Single', 'Twin Sharing', 'Triple Sharing', 'Quad Sharing'];
export const ENTITY_STATUSES = ['Active', 'Inactive', 'Maintenance'];
export const ALLOCATION_STATUSES = ['Active', 'Completed', 'Cancelled'];

const residents = [
  ['Aarav Jain', 'Madhya Pradesh', '9876000001'],
  ['Ritika Shah', 'Gujarat', '9876000002'],
  ['Kunal Mehta', 'Maharashtra', '9876000003'],
  ['Sneha Iyer', 'Karnataka', '9876000004'],
  ['Dev Malhotra', 'Punjab', '9876000005'],
  ['Ananya Nair', 'Kerala', '9876000006'],
  ['Rohit Verma', 'Uttar Pradesh', '9876000007'],
  ['Pooja Menon', 'Tamil Nadu', '9876000008'],
  ['Arjun Rao', 'Telangana', '9876000009'],
  ['Meera Kapoor', 'Delhi', '9876000010'],
  ['Vihaan Patel', 'Gujarat', '9876000011'],
  ['Isha Nair', 'Karnataka', '9876000012'],
];

export const propertyIds = propertyDemoData.map(({ id }) => id);

export const roomDemoData = (() => {
  const buildings = propertyIds.map((propertyId, index) => ({
    id: `${propertyId}-building-a`,
    propertyId,
    name: `Building ${String.fromCharCode(65 + index)}`,
    code: `BLD-${String(index + 1).padStart(2, '0')}`,
    status: 'Active',
    notes: index === 5 ? 'Reserved for the property refurbishment programme.' : '',
    createdAt: '2025-01-15T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
  }));

  const floors = buildings.flatMap((building, buildingIndex) =>
    Array.from({ length: 2 }, (_, floorIndex) => ({
      id: `${building.id}-floor-${floorIndex + 1}`,
      propertyId: building.propertyId,
      buildingId: building.id,
      number: floorIndex + 1,
      name: `Floor ${floorIndex + 1}`,
      status: 'Active',
      createdAt: '2025-01-15T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
    })),
  );

  const rooms = floors.flatMap((floor, floorIndex) =>
    Array.from({ length: 2 + (floorIndex >= floors.length - 6 ? 1 : 0) }, (_, roomIndex) => {
      const index = floorIndex * 3 + roomIndex;
      const roomNumber = `${floor.number}${String(roomIndex + 1).padStart(2, '0')}`;
      return {
        id: `${floor.id}-room-${roomNumber}`,
        propertyId: floor.propertyId,
        buildingId: floor.buildingId,
        floorId: floor.id,
        number: roomNumber,
        code: `RM-${String(index + 1).padStart(3, '0')}`,
        name: `Room ${roomNumber}`,
        category: index % 3 === 0 ? 'Double Sharing' : index % 3 === 1 ? 'Single Sharing' : 'Triple Sharing',
        type: 'Twin Sharing',
        bedCapacity: 2,
        bedConfiguration: 'Two standard beds',
        status: index === 28 ? 'Maintenance' : 'Active',
        monthlyRent: propertyDemoData.find(({ id }) => id === floor.propertyId).defaultRent,
        amenities: index % 2 === 0 ? ['Wi-Fi', 'Cupboard', 'Study Table'] : ['Wi-Fi', 'Cupboard', 'Attached Bath'],
        notes: '',
        createdAt: '2025-01-15T10:00:00.000Z',
        updatedAt: '2026-12-20T10:00:00.000Z',
      };
    }),
  ).slice(0, 30);

  const beds = rooms.flatMap((room) =>
    Array.from({ length: 2 }, (_, bedIndex) => ({
      id: `${room.id}-bed-${bedIndex + 1}`,
      propertyId: room.propertyId,
      buildingId: room.buildingId,
      floorId: room.floorId,
      roomId: room.id,
      number: bedIndex + 1,
      code: `${room.id.split('-room-').at(-1)}-B${bedIndex + 1}`,
      label: `Bed ${bedIndex + 1}`,
      type: bedIndex === 0 ? 'Single Bed' : 'Bunk Bed - Lower',
      status: room.status === 'Maintenance' ? 'Maintenance' : 'Available',
      monthlyRent: room.monthlyRent,
      securityDeposit: 10000,
      description: `${bedIndex === 0 ? 'Window-side' : 'Wardrobe-side'} bed with storage`,
      createdAt: '2025-01-15T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
    })),
  );

  const demoResidents = Array.from({ length: 36 }, (_, index) => {
    const [name, homeState, phone] = residents[index % residents.length];
    return {
      id: `room-resident-${String(index + 1).padStart(3, '0')}`,
      name: index < residents.length ? name : `${name} ${Math.floor(index / residents.length) + 1}`,
      phone: String(Number(phone) + Math.floor(index / residents.length) * 20),
      email: `${name.toLowerCase().replaceAll(' ', '.')}.${index + 1}@resident.demo`,
      homeState,
      status: 'Active',
      emergencyContact: `91234${String(56000 + index).padStart(5, '0')}`,
      createdAt: '2025-02-01T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
    };
  });

  const allocations = demoResidents.slice(0, 32).map((resident, index) => {
    const bed = beds[index];
    return {
      id: `allocation-${String(index + 1).padStart(3, '0')}`,
      propertyId: bed.propertyId,
      buildingId: bed.buildingId,
      floorId: bed.floorId,
      roomId: bed.roomId,
      bedId: bed.id,
      residentId: resident.id,
      startDate: `2026-${String((index % 9) + 1).padStart(2, '0')}-${String((index % 24) + 1).padStart(2, '0')}`,
      endDate: '',
      allocationDate: `2026-${String((index % 9) + 1).padStart(2, '0')}-${String((index % 24) + 1).padStart(2, '0')}`,
      expectedVacatingDate: '',
      releasedDate: '',
      residentName: resident.name,
      residentPhone: resident.phone,
      status: 'Active',
      monthlyRent: bed.monthlyRent,
      securityDeposit: 10000,
      notes: 'Demo allocation',
      createdAt: '2026-01-15T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
    };
  });

  return { buildings, floors, rooms, beds, residents: demoResidents, allocations };
})();
