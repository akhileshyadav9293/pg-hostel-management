import { differenceInYears, format, parseISO } from 'date-fns';

export function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

export function maskIdentity(value) {
  const text = String(value ?? '');
  if (text.length < 4) return '••••';
  return `${'•'.repeat(Math.max(0, text.length - 4))}${text.slice(-4)}`;
}

export function age(dateOfBirth) {
  if (!dateOfBirth) return null;
  const parsed = parseISO(dateOfBirth);
  return Number.isNaN(parsed.getTime()) ? null : differenceInYears(new Date(), parsed);
}

export function formatResidentDate(value) {
  if (!value) return '—';
  const parsed = parseISO(value);
  return Number.isNaN(parsed.getTime()) ? '—' : format(parsed, 'dd MMM yyyy');
}

export function residentHierarchy(resident, roomDomain) {
  const property = roomDomain.properties?.find((item) => item.id === resident.propertyId) ?? null;
  const building = roomDomain.buildings?.find((item) => item.id === resident.buildingId) ?? null;
  const floor = roomDomain.floors?.find((item) => item.id === resident.floorId) ?? null;
  const room = roomDomain.rooms?.find((item) => item.id === resident.roomId) ?? null;
  const bed = roomDomain.beds?.find((item) => item.id === resident.bedId) ?? null;
  return { property, building, floor, room, bed };
}

export function activeResidentAllocation(resident, allocations) {
  return allocations.find(
    (allocation) => allocation.residentId === resident.id && allocation.status === 'Active',
  ) ?? null;
}

export function csvEscape(value) {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
