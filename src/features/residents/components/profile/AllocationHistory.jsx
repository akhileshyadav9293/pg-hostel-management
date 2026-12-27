import { Clock3 } from 'lucide-react';

import { EmptyState } from '@/components/common/EmptyState';
import { Card } from '@/components/ui/Card';

import { formatResidentDate } from '../../utils/residentHelpers';

export function AllocationHistory({ resident, roomDomain }) {
  const allocations = roomDomain.allocations.filter((item) => item.residentId === resident.id).sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)));
  return <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><caption className="sr-only">Allocation history</caption><thead className="bg-muted/60"><tr>{['Property', 'Building', 'Room', 'Bed', 'Start Date', 'End Date', 'Reason', 'Status'].map((header) => <th className="px-4 py-3 font-medium text-muted-foreground" key={header}>{header}</th>)}</tr></thead><tbody className="divide-y divide-border">{allocations.map((item) => <tr key={item.id}><td className="px-4 py-3">{roomDomain.properties.find((property) => property.id === item.propertyId)?.name}</td><td className="px-4 py-3">{roomDomain.buildings.find((building) => building.id === item.buildingId)?.name}</td><td className="px-4 py-3">{roomDomain.rooms.find((room) => room.id === item.roomId)?.number}</td><td className="px-4 py-3">{roomDomain.beds.find((bed) => bed.id === item.bedId)?.number}</td><td className="px-4 py-3">{formatResidentDate(item.startDate)}</td><td className="px-4 py-3">{formatResidentDate(item.endDate)}</td><td className="px-4 py-3">{item.notes || 'Standard allocation'}</td><td className="px-4 py-3">{item.status}</td></tr>)}</tbody></table></div>{!allocations.length ? <EmptyState description="No bed history is available for this resident." icon={Clock3} title="No allocation history" /> : null}</Card>;
}
