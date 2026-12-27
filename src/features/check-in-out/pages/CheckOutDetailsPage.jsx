import { Link, Navigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { Printer } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatDate } from '@/utils/date';
import { cn } from '@/utils/cn';

import { OperationsNav } from '../components/OperationsNav';
import { useOperationsData } from '../hooks/useOperationsData';
import { useCheckInOutStore } from '../store/checkInOutStore';

const tabs = ['Overview', 'Resident & Stay', 'Checkout Information', 'Room Inspection', 'Inventory Return', 'Keys & Access', 'Meter Readings', 'Outstanding Dues', 'Settlement Summary', 'Activity Timeline'];

export function CheckOutDetailsPage() {
  const { id } = useParams();
  const data = useOperationsData();
  const state = useCheckInOutStore();
  const record = state.checkOuts.find((item) => item.id === id);
  const [tab, setTab] = useState('Overview');
  if (!record) return <Navigate replace to="/404" />;
  const resident = data.residents.find((item) => item.id === record.residentId);
  const inspection = state.inspections.find((item) => item.id === record.inspectionId || item.checkOutId === id);
  const returns = state.inventoryReturns.filter((item) => item.checkOutId === id);
  const keys = state.keyHandovers.filter((item) => item.checkOutId === id);
  const meters = state.meterReadings.filter((item) => item.checkOutId === id);
  const activities = state.activities.filter((item) => item.checkOutId === id);
  const property = data.roomDomain.properties.find((item) => item.id === record.propertyId);
  const room = data.roomDomain.rooms.find((item) => item.id === record.roomId);
  const bed = data.roomDomain.beds.find((item) => item.id === record.bedId);
  return <div className="mx-auto max-w-[1600px] space-y-6"><OperationsNav /><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><div className="flex items-center gap-2"><h1 className="text-2xl font-semibold">{record.id}</h1><StatusBadge status={record.status} /></div><p className="mt-1 text-sm text-muted-foreground">{record.residentName} · {property?.name} · Room {room?.number} / Bed {bed?.number} · {formatDate(record.checkOutDate)}</p></div><div className="flex gap-2 print:hidden"><Button asChild variant="secondary"><Link to={`/residents/${record.residentId}`}>View Resident</Link></Button><Button aria-label="Print checkout report" onClick={() => window.print()} size="icon" variant="ghost"><Printer /></Button></div></div><div aria-label="Checkout detail tabs" className="flex overflow-x-auto rounded-xl border border-border bg-card p-1 print:hidden" role="tablist">{tabs.map((item) => <button aria-selected={tab === item} className={cn('shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium', tab === item ? 'bg-primary/10 text-primary' : 'text-muted-foreground')} key={item} onClick={() => setTab(item)} role="tab" type="button">{item}</button>)}</div><section role="tabpanel">{['Overview', 'Resident & Stay', 'Checkout Information'].includes(tab) ? <Card className="p-5"><h2 className="font-semibold">{tab}</h2><dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[['Resident', record.residentName], ['Resident ID', resident?.residentId], ['Property', property?.name], ['Room', room?.number], ['Bed', bed?.number], ['Request date', formatDate(record.noticeDate)], ['Expected checkout', formatDate(record.expectedCheckOutDate)], ['Actual checkout', `${formatDate(record.checkOutDate)} ${record.checkOutTime}`], ['Reason', record.reason], ['Status', record.status], ['Handled by', record.handledBy], ['Allocation', record.allocationId]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-sm font-medium">{value || '—'}</dd></div>)}</dl></Card> : null}{tab === 'Room Inspection' ? <Card className="p-5"><h2 className="font-semibold">Room Inspection</h2>{inspection?.items.map((item) => <div className="border-b border-border py-3 text-sm" key={item.id}><p className="font-medium">{item.area} · {item.condition}</p><p className="text-xs text-muted-foreground">{item.notes}</p></div>)}{!inspection ? <p className="mt-4 text-sm text-muted-foreground">No inspection recorded.</p> : null}</Card> : null}{tab === 'Inventory Return' ? <Card className="p-5"><h2 className="font-semibold">Inventory Return</h2>{returns.map((item) => <p className="mt-3 text-sm" key={item.id}>{item.itemName}: {item.quantityReturned}/{item.quantityIssued} · {item.condition} · {item.notes}</p>)}</Card> : null}{tab === 'Keys & Access' ? <Card className="p-5"><h2 className="font-semibold">Keys & Access</h2>{keys.map((item) => <p className="mt-3 text-sm" key={item.id}>{item.keyType} · {item.keyCode} · {item.status}</p>)}</Card> : null}{tab === 'Meter Readings' ? <Card className="p-5"><h2 className="font-semibold">Meter Readings</h2>{meters.map((item) => <p className="mt-3 text-sm" key={item.id}>{item.meterType}: {item.previousReading} → {item.currentReading} · {item.unitsConsumed} units</p>)}</Card> : null}{tab === 'Outstanding Dues' ? <Card className="p-5"><h2 className="font-semibold">Outstanding Dues Placeholder</h2><p className="mt-3 text-sm text-muted-foreground">Monthly rent, late fees and unpaid amounts remain an integration point for Billing.</p><p className="mt-4 text-sm">Damage estimate: ₹{inspection?.damageCost ?? 0}</p></Card> : null}{tab === 'Settlement Summary' ? <Card className="p-5"><h2 className="font-semibold">Settlement Summary</h2><p className="mt-3 text-sm text-muted-foreground">Security deposit: ₹{resident?.securityDeposit ?? 0}. Refund decisions remain pending the Payments module.</p><p className="mt-2 text-sm">Final checkout: {record.status}</p></Card> : null}{tab === 'Activity Timeline' ? <Card className="p-5"><h2 className="font-semibold">Activity Timeline</h2>{activities.map((item) => <div className="border-l-2 border-primary/20 py-3 pl-4" key={item.id}><p className="text-sm font-medium">{item.title}</p><p className="text-xs text-muted-foreground">{item.description}</p></div>)}</Card> : null}</section></div>;
}
