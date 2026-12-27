import { ClipboardCheck, LogIn, LogOut, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatDate } from '@/utils/date';

import { OperationsNav } from '../components/OperationsNav';
import { OperationsStats } from '../components/OperationsStats';
import { useOperationsData } from '../hooks/useOperationsData';

function Widget({ title, rows, render, empty = 'No records' }) {
  return <Card className="p-5"><h2 className="font-semibold">{title}</h2>{rows.length ? <ul className="mt-4 divide-y divide-border">{rows.map((item) => <li className="py-3 first:pt-0" key={item.id}>{render(item)}</li>)}</ul> : <p className="mt-4 text-sm text-muted-foreground">{empty}</p>}</Card>;
}

export function CheckInOutDashboard() {
  const data = useOperationsData();
  const [propertyId, setPropertyId] = useState('all');
  const [days, setDays] = useState('3650');
  const cutoff = useMemo(() => { const date = new Date(); date.setDate(date.getDate() - Number(days)); return date.toISOString().slice(0, 10); }, [days]);
  const match = (item) => (propertyId === 'all' || item.propertyId === propertyId);
  const checkIns = data.checkIns.filter((item) => match(item) && item.checkInDate >= cutoff);
  const checkOuts = data.checkOuts.filter((item) => match(item) && item.checkOutDate >= cutoff);
  const inspections = data.inspections.filter(match);
  const today = new Date().toISOString().slice(0, 10);
  const roomName = (id) => data.roomDomain.rooms.find((item) => item.id === id)?.number ?? '—';
  const propertyName = (id) => data.roomDomain.properties.find((item) => item.id === id)?.name ?? '—';
  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <OperationsNav />
      <PageHeader actions={<Button asChild><Link to="/check-in-out/check-in/add"><Plus />New Check-in</Link></Button>} description="Resident arrivals, departures, handovers and room inspections." title="Check-in / Check-out" />
      <div className="flex flex-col gap-3 sm:flex-row"><FilterDropdown label="Property" onChange={(event) => setPropertyId(event.target.value)} options={[{ label: 'All properties', value: 'all' }, ...data.roomDomain.properties.map((item) => ({ label: item.name, value: item.id }))]} value={propertyId} /><FilterDropdown label="Date range" onChange={(event) => setDays(event.target.value)} options={[{ label: 'Last 7 days', value: '7' }, { label: 'Last 30 days', value: '30' }, { label: 'Last 90 days', value: '90' }, { label: 'All records', value: '3650' }]} value={days} /></div>
      <OperationsStats checkIns={checkIns} checkOuts={checkOuts} inspections={inspections} occupiedBeds={data.roomDomain.beds.filter((bed) => bed.status === 'Occupied' && (propertyId === 'all' || bed.propertyId === propertyId)).length} />
      <Card className="p-5"><h2 className="font-semibold">Quick Actions</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{[[LogIn, 'New Check-in', '/check-in-out/check-in/add'], [LogOut, 'New Check-out', '/check-in-out/check-out/add'], [ClipboardCheck, 'Start Room Inspection', '/check-in-out/inspections'], [LogIn, 'View Check-in Schedule', '/check-in-out/check-ins'], [LogOut, 'View Check-out Schedule', '/check-in-out/check-outs']].map(([Icon, label, to]) => <Button asChild key={label} variant="secondary"><Link to={to}><Icon />{label}</Link></Button>)}</div></Card>
      <div className="grid gap-6 xl:grid-cols-2">
        <Widget empty="No arrivals today." rows={checkIns.filter((item) => item.checkInDate === today)} title="Today's Arrival Schedule" render={(item) => <div className="flex justify-between gap-3"><div><Link className="text-sm font-medium hover:text-primary" to={`/check-in-out/check-in/${item.id}`}>{item.residentName}</Link><p className="text-xs text-muted-foreground">{propertyName(item.propertyId)} · Room {roomName(item.roomId)}</p></div><StatusBadge status={item.status} /></div>} />
        <Widget empty="No departures today." rows={checkOuts.filter((item) => item.checkOutDate === today)} title="Today's Departure Schedule" render={(item) => <div className="flex justify-between gap-3"><div><Link className="text-sm font-medium hover:text-primary" to={`/check-in-out/check-out/${item.id}`}>{item.residentName}</Link><p className="text-xs text-muted-foreground">{propertyName(item.propertyId)} · Room {roomName(item.roomId)}</p></div><StatusBadge status={item.status} /></div>} />
        <Widget rows={checkIns.filter((item) => item.checkInDate > today && item.status === 'Scheduled').slice(0, 6)} title="Upcoming Check-ins" render={(item) => <div><Link className="text-sm font-medium hover:text-primary" to={`/check-in-out/check-in/${item.id}`}>{item.residentName}</Link><p className="text-xs text-muted-foreground">{formatDate(item.checkInDate)} · {item.checkInTime}</p></div>} />
        <Widget rows={checkOuts.filter((item) => item.checkOutDate > today && item.status !== 'Completed').slice(0, 6)} title="Upcoming Check-outs" render={(item) => <div><Link className="text-sm font-medium hover:text-primary" to={`/check-in-out/check-out/${item.id}`}>{item.residentName}</Link><p className="text-xs text-muted-foreground">{formatDate(item.checkOutDate)} · {item.status}</p></div>} />
        <Widget empty="No pending handover or verification records." rows={checkIns.filter((item) => !item.identityVerified || !item.agreementSigned).slice(0, 6)} title="Pending Document Verification" render={(item) => <p className="text-sm">{item.residentName} · <span className="text-muted-foreground">{item.id}</span></p>} />
        <Widget empty="No pending room handover." rows={checkIns.filter((item) => item.status === 'Scheduled').slice(0, 6)} title="Pending Room Handover" render={(item) => <p className="text-sm">{item.residentName} · Room {roomName(item.roomId)}</p>} />
        <Widget empty="No pending inspections." rows={inspections.filter((item) => item.status === 'Pending').slice(0, 6)} title="Pending Checkout Inspections" render={(item) => <p className="text-sm">{item.residentName} · {item.id}</p>} />
        <Card className="p-5"><h2 className="font-semibold">Property-wise Check-in Statistics</h2><div className="mt-4 grid grid-cols-2 gap-3">{data.roomDomain.properties.filter((property) => propertyId === 'all' || property.id === propertyId).map((property) => <div className="rounded-lg bg-muted/40 p-3" key={property.id}><p className="text-xs text-muted-foreground">{property.name}</p><p className="mt-1 text-xl font-semibold">{checkIns.filter((item) => item.propertyId === property.id).length}</p><p className="text-[11px] text-muted-foreground">{checkOuts.filter((item) => item.propertyId === property.id).length} check-outs</p></div>)}</div></Card>
        <Widget rows={data.activities.filter((item) => item.type === 'checked-in' && match(item)).slice(0, 6)} title="Recent Check-in Activities" render={(item) => <div><p className="text-sm font-medium">{item.title}</p><p className="text-xs text-muted-foreground">{item.description}</p></div>} />
        <Widget rows={data.activities.filter((item) => item.type === 'checked-out' && match(item)).slice(0, 6)} title="Recent Check-out Activities" render={(item) => <div><p className="text-sm font-medium">{item.title}</p><p className="text-xs text-muted-foreground">{item.description}</p></div>} />
      </div>
    </div>
  );
}
