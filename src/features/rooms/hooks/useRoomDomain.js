import { useMemo } from 'react';

import { usePropertyStore } from '@/features/properties/store/propertyStore';

import { useRoomManagementStore } from '../store/roomManagementStore';
import { deriveBed, deriveRoom } from '../utils/roomUtils';

export function useRoomDomain() {
  const properties = usePropertyStore((state) => state.properties);
  const buildings = useRoomManagementStore((state) => state.buildings);
  const floors = useRoomManagementStore((state) => state.floors);
  const rooms = useRoomManagementStore((state) => state.rooms);
  const beds = useRoomManagementStore((state) => state.beds);
  const residents = useRoomManagementStore((state) => state.residents);
  const allocations = useRoomManagementStore((state) => state.allocations);

  return useMemo(() => {
    const propertyMap = Object.fromEntries(properties.map((property) => [property.id, property]));
    const buildingMap = Object.fromEntries(buildings.map((building) => [building.id, building]));
    const floorMap = Object.fromEntries(floors.map((floor) => [floor.id, floor]));
    const roomMap = Object.fromEntries(rooms.map((room) => [room.id, room]));
    const domain = { buildings, floors, rooms, beds, residents, allocations };

    return {
      properties,
      propertyMap,
      buildingMap,
      floorMap,
      roomMap,
      buildings: buildings.map((building) => ({
        ...building,
        propertyName: propertyMap[building.propertyId]?.name ?? 'Unknown property',
      })),
      floors: floors.map((floor) => ({
        ...floor,
        propertyName: propertyMap[floor.propertyId]?.name ?? 'Unknown property',
        buildingName: buildingMap[floor.buildingId]?.name ?? 'Unknown building',
      })),
      rooms: rooms.map((room) => ({
        ...deriveRoom(room, domain),
        propertyName: propertyMap[room.propertyId]?.name ?? 'Unknown property',
        buildingName: buildingMap[room.buildingId]?.name ?? 'Unknown building',
        floorName: floorMap[room.floorId]?.name ?? 'Unknown floor',
      })),
      beds: beds.map((bed) => ({
        ...deriveBed(bed, allocations, residents),
        propertyName: propertyMap[bed.propertyId]?.name ?? 'Unknown property',
        buildingName: buildingMap[bed.buildingId]?.name ?? 'Unknown building',
        floorName: floorMap[bed.floorId]?.name ?? 'Unknown floor',
        roomNumber: roomMap[bed.roomId]?.number ?? '—',
      })),
      residents,
      allocations,
      domain,
    };
  }, [properties, buildings, floors, rooms, beds, residents, allocations]);
}
