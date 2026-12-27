import { slug } from '../utils/propertyUtils';

const ID_PREFIX = 'property';

export function nextPropertyCode(properties) {
  const highest = properties.reduce((max, property) => {
    const match = property.code?.match(/(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `HVN-DEMO-${String(highest + 1).padStart(3, '0')}`;
}

export function uniquePropertyId(name, properties) {
  const base = slug(name || ID_PREFIX) || ID_PREFIX;
  let id = `${base}-${Date.now().toString(36)}`;
  while (properties.some((property) => property.id === id)) {
    id = `${base}-${Math.random().toString(36).slice(2, 8)}`;
  }
  return id;
}

function escapeCsv(value) {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function propertyToCsvRows(property) {
  return [
    ['Property Details'],
    ['Field', 'Value'],
    ['Property Name', property.name],
    ['Property Code', property.code],
    ['Type', property.type],
    ['Category', property.category],
    ['Status', property.status],
    ['Owner', property.ownerName],
    ['Manager', property.manager],
    ['Primary Contact', property.primaryContact],
    ['Email', property.email],
    ['Address', property.addressLine1],
    ['City', property.city],
    ['State', property.state],
    ['PIN Code', property.pinCode],
    ['Country', property.country],
    ['Buildings', property.buildingsCount],
    ['Floors', property.floors],
    ['Rooms', property.totalRooms],
    ['Beds', property.totalBeds],
    ['Occupied Beds', property.occupiedBeds],
    ['Available Beds', Math.max(0, property.totalBeds - property.occupiedBeds)],
    ['Occupancy %', Number(((property.occupiedBeds / property.totalBeds) * 100 || 0).toFixed(1))],
    ['Default Rent (INR)', property.defaultRent],
    ['Security Deposit (INR)', property.securityDeposit],
    ['Monthly Revenue (INR)', property.financials?.monthlyRevenue ?? 0],
    ['Pending Rent (INR)', property.financials?.pendingRent ?? 0],
    ['Amenities', (property.amenities ?? []).join('; ')],
    ['Opening Date', property.openingDate],
  ];
}

export function downloadPropertyCsv(property) {
  const csv = propertyToCsvRows(property)
    .map((row) => row.map(escapeCsv).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slug(property.code)}-details.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.addEventListener('error', () => reject(new Error(`Could not read ${file.name}`)));
    reader.readAsDataURL(file);
  });
}
