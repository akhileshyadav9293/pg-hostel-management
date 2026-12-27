export {
  ALLOCATION_STATUSES,
  ENTITY_STATUSES,
  ROOM_TYPES,
  propertyIds,
  roomDemoData,
} from './roomDemoData';

import { roomDemoData } from './roomDemoData';

export const {
  buildings: demoBuildings,
  floors: demoFloors,
  rooms: demoRooms,
  beds: demoBeds,
  residents: demoResidents,
  allocations: demoAllocations,
} = roomDemoData;

export const roomManagementDemoData = roomDemoData;
export default roomDemoData;
