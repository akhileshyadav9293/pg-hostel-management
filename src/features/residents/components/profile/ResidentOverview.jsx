import { CalendarDays, IndianRupee, Phone, Shield, UserRound } from 'lucide-react';

import { StatCard } from '@/components/common/StatCard';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { age, formatResidentDate } from '../../utils/residentHelpers';

function DetailCard({ title, icon: Icon, items }) {
  return <Card className="p-5"><h3 className="flex items-center gap-2 font-semibold"><Icon className="size-4 text-primary" />{title}</h3><dl className="mt-4 grid grid-cols-2 gap-4 text-sm">{items.map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words font-medium">{value || '—'}</dd></div>)}</dl></Card>;
}

export function ResidentOverview({ resident, roomDomain, allocation }) {
  const property = roomDomain.properties.find((item) => item.id === resident.propertyId);
  const building = roomDomain.buildings.find((item) => item.id === resident.buildingId);
  const floor = roomDomain.floors.find((item) => item.id === resident.floorId);
  const room = roomDomain.rooms.find((item) => item.id === resident.roomId);
  const bed = roomDomain.beds.find((item) => item.id === resident.bedId);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard icon={IndianRupee} title="Monthly Rent" value={formatCurrency(resident.monthlyRent ?? 0)} /><StatCard icon={Shield} title="Security Deposit" value={formatCurrency(resident.securityDeposit ?? 0)} /><StatCard icon={CalendarDays} title="Check-in" value={formatResidentDate(resident.checkInDate)} /><StatCard icon={UserRound} title="Stay Type" value={resident.stayType} description={resident.expectedCheckOutDate ? `Expected ${formatResidentDate(resident.expectedCheckOutDate)}` : 'No expected checkout'} /></div>
      <div className="grid gap-5 xl:grid-cols-2">
        <DetailCard icon={UserRound} items={[[ 'Full name', resident.fullName ], ['Age', age(resident.dateOfBirth) ? `${age(resident.dateOfBirth)} years` : '—'], ['Gender', resident.gender], ['Marital status', resident.maritalStatus], ['Nationality', resident.nationality], ['Blood group', resident.bloodGroup]]} title="Personal Information" />
        <DetailCard icon={Phone} items={[[ 'Primary mobile', resident.mobile ], ['Alternate mobile', resident.alternateMobile ], ['Email', resident.email ], ['WhatsApp', resident.whatsappNumber ], ['Occupation', resident.occupationType ], ['Company / College', resident.companyOrCollege ]]} title="Contact & Work" />
        <DetailCard icon={UserRound} items={[[ 'Guardian', resident.guardianName ], ['Relationship', resident.guardianRelationship ], ['Guardian mobile', resident.guardianMobile ], ['Guardian email', resident.guardianEmail ], ['Address', resident.guardianAddress ]]} title="Guardian Information" />
        <DetailCard icon={Shield} items={[[ 'Contact person', resident.emergencyContactName ], ['Relationship', resident.emergencyRelationship ], ['Mobile', resident.emergencyMobile ], ['Alternate', resident.emergencyAlternateMobile ]]} title="Emergency Contact" />
        <DetailCard icon={CalendarDays} items={[[ 'Property', property?.name ], ['Building', building?.name ], ['Floor', floor?.name ], ['Room', room?.number ], ['Bed', bed?.number ], ['Allocation', allocation ? 'Active' : 'Not allocated' ]]} title="Current Stay" />
      </div>
    </div>
  );
}
