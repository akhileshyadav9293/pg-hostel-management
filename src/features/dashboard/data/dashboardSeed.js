import { demoPropertyOptions } from '@/data/mock/demoData';

const propertyDetails = [
  { id: 'sunrise-residency', city: 'Bengaluru', roomCount: 16, openedDaysAgo: 900 },
  { id: 'maple-house', city: 'Pune', roomCount: 12, openedDaysAgo: 540 },
  { id: 'urban-nest', city: 'Hyderabad', roomCount: 10, openedDaysAgo: 130 },
];

export const propertySeeds = propertyDetails.map((property) => ({
  ...property,
  name: demoPropertyOptions.find((option) => option.value === property.id).label,
}));

export const sharingPattern = [1, 2, 3, 2, 3, 2];

export const monthlyRentBySharing = { 1: 14000, 2: 10500, 3: 8500 };

export const firstNames = [
  'Rohan', 'Priya', 'Ananya', 'Vikram', 'Sneha', 'Arjun', 'Kavya', 'Rahul', 'Isha',
  'Karan', 'Meera', 'Aditya', 'Pooja', 'Nikhil', 'Divya', 'Siddharth', 'Neha',
  'Manish', 'Riya', 'Harsh', 'Swati', 'Amit', 'Tanvi', 'Deepak', 'Shreya', 'Varun',
  'Nisha', 'Gaurav', 'Aishwarya', 'Yash', 'Simran', 'Abhishek', 'Lakshmi', 'Farhan',
  'Zoya', 'Joseph', 'Gurpreet',
];

export const lastNames = [
  'Sharma', 'Nair', 'Iyer', 'Reddy', 'Patel', 'Gupta', 'Singh', 'Menon', 'Das',
  'Kulkarni', 'Joshi', 'Rao', 'Verma', 'Khan', 'Bose', 'Shetty', 'Mishra',
  'Chauhan', 'Pillai', 'Desai', 'Banerjee', 'Kapoor', 'Fernandes', 'Yadav',
  'Agarwal', 'Bhat', 'Saxena', 'Thomas', 'Kaur', 'Naidu', 'Ghosh',
];

export const extraBookingDaysAgo = [0, 0, 1, 2, 4, 5, 8, 11, 15, 19, 24, 33, 41, 52, 66, 80, 97, 120];

export const complaintSeeds = [
  { title: 'Water heater not working', propertyId: 'sunrise-residency', room: '102', priority: 'High', status: 'Open', hoursAgo: 2 },
  { title: 'Wi-Fi dropping on 2nd floor', propertyId: 'maple-house', room: '203', priority: 'Medium', status: 'In Progress', hoursAgo: 7 },
  { title: 'Ceiling fan making noise', propertyId: 'urban-nest', room: '101', priority: 'Low', status: 'Open', hoursAgo: 21 },
  { title: 'Leaking bathroom tap', propertyId: 'sunrise-residency', room: '304', priority: 'Medium', status: 'In Progress', hoursAgo: 44 },
  { title: 'Food quality at dinner', propertyId: 'maple-house', room: '101', priority: 'Medium', status: 'Resolved', hoursAgo: 96 },
  { title: 'Cupboard lock broken', propertyId: 'urban-nest', room: '204', priority: 'Low', status: 'Resolved', hoursAgo: 190 },
  { title: 'Power socket sparking', propertyId: 'sunrise-residency', room: '201', priority: 'High', status: 'Resolved', hoursAgo: 390 },
  { title: 'Housekeeping missed twice', propertyId: 'maple-house', room: '302', priority: 'Low', status: 'Resolved', hoursAgo: 820 },
  { title: 'Geyser switch damaged', propertyId: 'sunrise-residency', room: '403', priority: 'Medium', status: 'Resolved', hoursAgo: 1100 },
  { title: 'Drain blocked in washroom', propertyId: 'maple-house', room: '204', priority: 'High', status: 'Resolved', hoursAgo: 1500 },
];

export const notificationSeeds = [
  { title: 'Rent reminders sent', message: 'Automated reminders went out to residents with open invoices.', type: 'info', propertyId: null, minutesAgo: 35, unread: true },
  { title: 'Fire safety inspection', message: 'Annual inspection is scheduled for next week.', type: 'warning', propertyId: 'sunrise-residency', minutesAgo: 180, unread: true },
  { title: 'Water tank cleaning', message: 'Cleaning completed and verified by the warden.', type: 'success', propertyId: 'maple-house', minutesAgo: 1300, unread: true },
  { title: 'Internet plan renewal', message: 'The broadband plan renews in 5 days.', type: 'warning', propertyId: 'urban-nest', minutesAgo: 2900, unread: false },
  { title: 'Backup completed', message: 'Demo workspace data was backed up successfully.', type: 'success', propertyId: null, minutesAgo: 4400, unread: false },
];
