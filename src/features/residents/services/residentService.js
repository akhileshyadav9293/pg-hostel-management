import { csvEscape } from '../utils/residentHelpers';
import { csvFile, shareOrDownloadFile } from '@/utils/shareFile';

export function residentCsvRows(residents, roomDomain) {
  return [
    ['Resident ID', 'Full Name', 'Mobile', 'Email', 'Property', 'Building', 'Floor', 'Room', 'Bed', 'Check-in Date', 'Monthly Rent (INR)', 'Status', 'Gender', 'Occupation'],
    ...residents.map((resident) => {
      const property = roomDomain.properties.find((item) => item.id === resident.propertyId);
      const building = roomDomain.buildings.find((item) => item.id === resident.buildingId);
      const floor = roomDomain.floors.find((item) => item.id === resident.floorId);
      const room = roomDomain.rooms.find((item) => item.id === resident.roomId);
      const bed = roomDomain.beds.find((item) => item.id === resident.bedId);
      return [
        resident.residentId,
        resident.fullName,
        resident.mobile,
        resident.email,
        property?.name,
        building?.name,
        floor?.name,
        room?.number,
        bed?.number,
        resident.checkInDate,
        resident.monthlyRent,
        resident.status,
        resident.gender,
        resident.occupationType,
      ];
    }),
  ];
}

export function downloadResidentsCsv(residents, roomDomain) {
  const csv = residentCsvRows(residents, roomDomain)
    .map((row) => row.map(csvEscape).join(','))
    .join('\r\n');
  const filename = `residents-${new Date().toISOString().slice(0, 10)}.csv`;
  return shareOrDownloadFile(csvFile(filename, csv), 'HPM residents report');
}

export function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.addEventListener('error', () => reject(new Error(`Could not read ${file.name}`)));
    reader.readAsDataURL(file);
  });
}
