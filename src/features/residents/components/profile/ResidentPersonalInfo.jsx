import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

import { formatResidentDate, maskIdentity } from '../../utils/residentHelpers';

export function ResidentPersonalInfo({ resident }) {
  const [reveal, setReveal] = useState(false);
  const displayIdentity = (value) => reveal ? value || '—' : maskIdentity(value);
  const groups = [
    ['Personal Information', [['Full Name', resident.fullName], ['Gender', resident.gender], ['Date of Birth', formatResidentDate(resident.dateOfBirth)], ['Marital Status', resident.maritalStatus], ['Blood Group', resident.bloodGroup], ['Nationality', resident.nationality]]],
    ['Identity Information', [['Document Type', resident.identityDocumentType], ['Document Number', displayIdentity(resident.identityDocumentNumber)], ['Aadhaar', displayIdentity(resident.aadhaarNumber)], ['PAN', displayIdentity(resident.panNumber)]]],
    ['Current Address', [['Address Line 1', resident.currentAddressLine1], ['Address Line 2', resident.currentAddressLine2], ['City', resident.currentCity], ['State', resident.currentState], ['Pincode', resident.currentPincode], ['Country', resident.currentCountry]]],
    ['Permanent Address', [['Address Line 1', resident.permanentAddressLine1], ['Address Line 2', resident.permanentAddressLine2], ['City', resident.permanentCity], ['State', resident.permanentState], ['Pincode', resident.permanentPincode], ['Country', resident.permanentCountry]]],
  ];
  return <div className="space-y-5"><div className="flex justify-end"><Button onClick={() => setReveal((value) => !value)} size="sm" variant="secondary">{reveal ? <EyeOff /> : <Eye />}{reveal ? 'Mask identity' : 'Reveal identity'}</Button></div>{groups.map(([title, rows]) => <Card className="p-5" key={title}><h2 className="font-semibold">{title}</h2><dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rows.map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value || '—'}</dd></div>)}</dl></Card>)}</div>;
}
