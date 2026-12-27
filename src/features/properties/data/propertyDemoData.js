import { PROPERTY_IMAGE_PATHS } from './propertyConstants';

const residents = [
  ['Aarav Jain', 'Madhya Pradesh', '9876543210'],
  ['Ritika Shah', 'Gujarat', '9876543211'],
  ['Kunal Mehta', 'Maharashtra', '9876543212'],
  ['Sneha Iyer', 'Karnataka', '9876543213'],
  ['Dev Malhotra', 'Punjab', '9876543214'],
  ['Ananya Nair', 'Kerala', '9876543215'],
  ['Rohit Verma', 'Uttar Pradesh', '9876543216'],
  ['Pooja Menon', 'Tamil Nadu', '9876543217'],
];

const buildingNames = ['Main Block', 'Annex Block', 'North Block'];
const roomTypes = ['Single', 'Twin Sharing', 'Triple Sharing', 'Quad Sharing'];

function createBuildings(propertyId, count, floors, rooms, beds, occupied) {
  return Array.from({ length: count }, (_, index) => {
    const remainingBuildings = count - index;
    const buildingRooms =
      Math.floor(rooms / remainingBuildings) + (index === 0 ? rooms % remainingBuildings : 0);
    const buildingBeds = Math.floor(beds / remainingBuildings) + (index === 0 ? beds % remainingBuildings : 0);
    const buildingOccupied =
      Math.floor(occupied / remainingBuildings) + (index === 0 ? occupied % remainingBuildings : 0);

    return {
      id: `${propertyId}-building-${index + 1}`,
      name: buildingNames[index] ?? `Block ${String.fromCharCode(65 + index)}`,
      floors,
      totalRooms: buildingRooms,
      totalBeds: buildingBeds,
      occupiedBeds: Math.min(buildingOccupied, buildingBeds),
      status: 'Active',
    };
  });
}

function createRooms(property, offset) {
  const count = Math.min(property.totalRooms, 8);
  let occupiedRemaining = property.occupiedBeds;

  return Array.from({ length: count }, (_, index) => {
    const bedCount = index % 4 === 0 ? 1 : index % 3 === 0 ? 3 : 2;
    const occupiedBeds = Math.min(bedCount, Math.max(0, occupiedRemaining));
    occupiedRemaining -= occupiedBeds;
    const building = property.buildings[index % property.buildings.length];

    return {
      id: `${property.id}-room-${index + 1}`,
      number: `${Math.floor(index / 2) + 1}${String(index % 2 + 1).padStart(2, '0')}`,
      buildingId: building.id,
      building: building.name,
      floor: index % property.floors + 1,
      category: roomTypes[(offset + index) % roomTypes.length],
      totalBeds: bedCount,
      occupiedBeds,
      availableBeds: bedCount - occupiedBeds,
      status: occupiedBeds === bedCount ? 'Occupied' : occupiedBeds > 0 ? 'Partially Occupied' : 'Available',
    };
  });
}

function createResidents(property, indexOffset, count = 6) {
  return Array.from({ length: Math.min(count, property.occupiedBeds) }, (_, index) => ({
    id: `${property.id}-resident-${index + 1}`,
    name: residents[(indexOffset + index) % residents.length][0],
    homeState: residents[(indexOffset + index) % residents.length][1],
    contact: residents[(indexOffset + index) % residents.length][2],
    roomNumber: `${Math.floor(index / 2) + 1}${String(index % 2 + 1).padStart(2, '0')}`,
    bedNumber: index % 2 + 1,
    checkInDate: `2025-${String((indexOffset % 9) + 1).padStart(2, '0')}-${String((index % 24) + 4).padStart(2, '0')}`,
    monthlyRent: property.defaultRent + (index % 3) * 500,
    status: index === 5 && property.status === 'Inactive' ? 'Notice Period' : 'Active',
  }));
}

const activityTemplates = [
  { type: 'created', title: 'Property created', description: 'Property profile and inventory were added.' },
  { type: 'updated', title: 'Property details updated', description: 'Contact and pricing information was reviewed.' },
  { type: 'booking', title: 'New booking received', description: 'A resident booking was confirmed.' },
  { type: 'payment', title: 'Rent payment recorded', description: 'Monthly rent collection was reconciled.' },
  { type: 'status', title: 'Status reviewed', description: 'Property status was checked by the administrator.' },
];

const seedProperties = [
  {
    id: 'sunrise-residency', name: 'Sunrise Residency', code: 'HVN-IND-001', type: 'Boys PG',
    category: 'Premium', city: 'Indore', state: 'Madhya Pradesh', pinCode: '452010',
    addressLine1: '24, Scheme No. 54, Vijay Nagar', addressLine2: 'Near C21 Business Park',
    buildingsCount: 2, floors: 4, totalRooms: 32, totalBeds: 64, occupiedBeds: 55,
    defaultRent: 9500, securityDeposit: 15000, bookingAmount: 3000, status: 'Active',
    coverImage: PROPERTY_IMAGE_PATHS[0], amenities: ['Wi-Fi', 'CCTV', 'Parking', 'Laundry', 'Food / Mess', 'AC', 'Power Backup', 'Housekeeping', 'Water Supply', 'Common Area', 'Security Guard', 'Lift', 'Refrigerator'],
  },
  {
    id: 'maple-house', name: 'Maple House', code: 'HVN-BPL-002', type: 'Girls PG',
    category: 'Managed', city: 'Bhopal', state: 'Madhya Pradesh', pinCode: '462011',
    addressLine1: 'Plot 18, Zone II, M.P. Nagar', addressLine2: 'Behind DB City Mall',
    buildingsCount: 1, floors: 3, totalRooms: 24, totalBeds: 48, occupiedBeds: 42,
    defaultRent: 9000, securityDeposit: 14000, bookingAmount: 2500, status: 'Active',
    coverImage: PROPERTY_IMAGE_PATHS[1], amenities: ['Wi-Fi', 'CCTV', 'Parking', 'Laundry', 'Food / Mess', 'Power Backup', 'Housekeeping', 'Water Supply', 'Common Area', 'Security Guard', 'Refrigerator'],
  },
  {
    id: 'urban-nest', name: 'The Urban Nest', code: 'HVN-PUN-003', type: 'Co-living',
    category: 'Premium', city: 'Pune', state: 'Maharashtra', pinCode: '411057',
    addressLine1: '9, Blue Ridge Road, Hinjawadi', addressLine2: 'Phase 1, Rajiv Gandhi Infotech Park',
    buildingsCount: 2, floors: 5, totalRooms: 44, totalBeds: 88, occupiedBeds: 76,
    defaultRent: 12500, securityDeposit: 20000, bookingAmount: 4000, status: 'Active',
    coverImage: PROPERTY_IMAGE_PATHS[2], amenities: ['Wi-Fi', 'CCTV', 'Parking', 'Laundry', 'Food / Mess', 'AC', 'Power Backup', 'Housekeeping', 'Water Supply', 'Common Area', 'Security Guard', 'Lift', 'Gym', 'Refrigerator'],
  },
  {
    id: 'garden-view-hostel', name: 'Garden View Hostel', code: 'HVN-BLR-004', type: 'Boys Hostel',
    category: 'Standard', city: 'Bangalore', state: 'Karnataka', pinCode: '560066',
    addressLine1: '56, 5th Cross, Whitefield', addressLine2: 'Near ITPL Main Road',
    buildingsCount: 3, floors: 4, totalRooms: 72, totalBeds: 144, occupiedBeds: 126,
    defaultRent: 7800, securityDeposit: 12000, bookingAmount: 2000, status: 'Active',
    coverImage: PROPERTY_IMAGE_PATHS[3], amenities: ['Wi-Fi', 'CCTV', 'Parking', 'Laundry', 'Food / Mess', 'Power Backup', 'Housekeeping', 'Water Supply', 'Common Area', 'Security Guard'],
  },
  {
    id: 'sapphire-womens-hostel', name: 'Sapphire Women’s Hostel', code: 'HVN-IND-005', type: 'Girls Hostel',
    category: 'Premium', city: 'Indore', state: 'Madhya Pradesh', pinCode: '452001',
    addressLine1: '102, AB Road, Geeta Bhawan', addressLine2: 'Opposite Sayaji Hotel',
    buildingsCount: 2, floors: 4, totalRooms: 36, totalBeds: 72, occupiedBeds: 48,
    defaultRent: 8500, securityDeposit: 12000, bookingAmount: 2500, status: 'Active',
    coverImage: PROPERTY_IMAGE_PATHS[4], amenities: ['Wi-Fi', 'CCTV', 'Parking', 'Laundry', 'Food / Mess', 'AC', 'Power Backup', 'Housekeeping', 'Water Supply', 'Common Area', 'Security Guard', 'Lift'],
  },
  {
    id: 'riverside-boys-pg', name: 'Riverside Boys PG', code: 'HVN-PUN-006', type: 'Boys PG',
    category: 'Economy', city: 'Pune', state: 'Maharashtra', pinCode: '411038',
    addressLine1: '15, Kothrud Industrial Estate', addressLine2: 'Near Vanaz Metro Station',
    buildingsCount: 1, floors: 3, totalRooms: 20, totalBeds: 40, occupiedBeds: 0,
    defaultRent: 6500, securityDeposit: 10000, bookingAmount: 1500, status: 'Inactive',
    coverImage: PROPERTY_IMAGE_PATHS[5], amenities: ['Wi-Fi', 'CCTV', 'Laundry', 'Power Backup', 'Water Supply', 'Common Area'],
  },
];

function createProperty(seed, index) {
  const maxCapacity = seed.totalBeds;
  const pendingShare = [0.045, 0.07, 0.03, 0.06, 0.09, 0][index];
  const monthlyRevenue = seed.occupiedBeds * seed.defaultRent;
  const pendingRent = Math.round(monthlyRevenue * pendingShare);
  const rentCollected = Math.max(0, monthlyRevenue - pendingRent);
  const expenses = Math.round(monthlyRevenue * (0.24 + index * 0.012));
  const depositCollected = seed.occupiedBeds * seed.securityDeposit;
  const id = seed.id;
  const buildings = createBuildings(id, seed.buildingsCount, seed.floors, seed.totalRooms, seed.totalBeds, seed.occupiedBeds);
  const property = {
    ...seed,
    ownerName: ['Amit Malhotra', 'Neha Shrivastava', 'Karan Shah', 'Ravi Gowda', 'Sunita Maheshwari', 'Prakash Kulkarni'][index],
    primaryContact: `98${String(76543210 + index).padStart(8, '0')}`,
    alternateContact: `97${String(65432100 + index).padStart(8, '0')}`,
    email: `admin@${id.replaceAll('-', '')}.demo`,
    manager: ['Raghav Soni', 'Priya Bansal', 'Vivek Patil', 'Nisha Rao', 'Farhan Sheikh', 'Mehul Joshi'][index],
    emergencyContact: `91${String(11223300 + index).padStart(8, '0')}`,
    country: 'India',
    maxCapacity,
    latePaymentFee: 100,
    rentDueDate: 5,
    electricityCharges: index % 2 ? 1200 : 1500,
    maintenanceCharges: 500 + index * 100,
    openingDate: `202${index % 4}-0${(index % 8) + 1}-15`,
    description: [
      'A professionally managed PG near Vijay Nagar with furnished rooms, daily housekeeping and chef-prepared meals.',
      'A secure women’s residence close to colleges and the central business district, with attentive on-site management.',
      'Contemporary co-living for students and professionals with flexible spaces, collaborative lounges and high-speed internet.',
      'A spacious hostel near Bengaluru’s technology corridor, offering practical accommodation and reliable services.',
      'A premium women’s hostel with dedicated security, nutrition-focused meals and comfortable furnished rooms.',
      'A value-led PG undergoing refurbishment, ready to welcome its next group of residents.',
    ][index],
    notes: 'All statutory licenses and fire-safety inspections are current for the demo record.',
    internalRemarks: 'Demo data only. Validate resident and document records before production use.',
    availableBeds: seed.totalBeds - seed.occupiedBeds,
    occupancyRate: (seed.occupiedBeds / seed.totalBeds) * 100,
    galleryImages: [
      PROPERTY_IMAGE_PATHS[(index + 1) % PROPERTY_IMAGE_PATHS.length],
      PROPERTY_IMAGE_PATHS[(index + 2) % PROPERTY_IMAGE_PATHS.length],
    ],
    buildings,
    financials: {
      monthlyRevenue,
      rentCollected,
      pendingRent,
      securityDepositCollected: depositCollected,
      expenses,
      netIncome: rentCollected - expenses,
      history: Array.from({ length: 6 }, (_, monthIndex) => ({
        month: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][monthIndex],
        income: Math.round(monthlyRevenue * (0.82 + monthIndex * 0.035)),
        expenses: Math.round(expenses * (0.86 + monthIndex * 0.022)),
      })),
    },
    bookings: [
      { id: `${id}-booking-1`, resident: residents[index % residents.length][0], date: '2026-12-24', amount: seed.bookingAmount, status: 'Confirmed' },
      { id: `${id}-booking-2`, resident: residents[(index + 1) % residents.length][0], date: '2026-12-21', amount: seed.bookingAmount, status: 'Pending' },
      { id: `${id}-booking-3`, resident: residents[(index + 2) % residents.length][0], date: '2026-12-19', amount: seed.bookingAmount, status: 'Confirmed' },
    ],
    documents: [
      { id: `${id}-document-1`, name: 'Property registration.pdf', type: 'application/pdf', category: 'Registration', uploadedAt: '2026-11-12', dataUrl: '', demo: true },
      { id: `${id}-document-2`, name: 'Resident agreement template.pdf', type: 'application/pdf', category: 'Agreement', uploadedAt: '2026-10-08', dataUrl: '', demo: true },
    ],
    activities: activityTemplates.map((activity, activityIndex) => ({
      ...activity,
      id: `${id}-activity-${activityIndex + 1}`,
      at: `2026-12-${String(27 - activityIndex * 4).padStart(2, '0')}T${String(10 + activityIndex).padStart(2, '0')}:30:00`,
      by: 'Aarav Mehta',
    })),
    createdAt: `2025-${String((index % 9) + 1).padStart(2, '0')}-15T10:00:00`,
    updatedAt: `2026-12-${String(23 - index).padStart(2, '0')}T15:00:00`,
  };

  return {
    ...property,
    rooms: createRooms(property, index),
    residents: createResidents(property, index, Math.min(6, property.occupiedBeds)),
  };
}

export const propertyDemoData = seedProperties.map(createProperty);
