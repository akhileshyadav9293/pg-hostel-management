import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { FormSection } from '@/features/properties/components/FormSection';
import { useResidentStore } from '@/features/residents/store/residentStore';
import { useBookingStore } from '@/features/bookings/store/bookingStore';
import { useRoomDomain } from '@/features/rooms/hooks/useRoomDomain';
import { useRoomManagementStore } from '@/features/rooms/store/roomManagementStore';

import { completeCheckIn } from '../services/checkInOutWorkflowService';
import { useCheckInOutStore } from '../store/checkInOutStore';
import { InspectionChecklist, HANDOVER_ITEMS, createChecklist } from './InspectionChecklist';
import { InventoryRows } from './InventoryRows';
import { KeyAccessFields } from './KeyAccessFields';

const documents = ['Aadhaar Card', 'PAN Card', 'Passport', 'Driving Licence', 'Voter ID', 'College / Company ID', 'Photograph', 'Other'];

export function CheckInForm() {
  const navigate = useNavigate();
  const domain = useRoomDomain();
  const bookings = useBookingStore((state) => state.bookings);
  const reservations = useBookingStore((state) => state.reservations);
  const residents = useResidentStore((state) => state.residents);
  const [confirm, setConfirm] = useState(false);
  const [form, setForm] = useState({
    selectionType: 'booking', bookingId: '', residentId: '', checkInDate: new Date().toISOString().slice(0, 10), checkInTime: '10:00',
    expectedCheckOutDate: '', stayType: 'Monthly', staff: 'Property Manager', manager: 'Aarav Mehta', notes: '', override: false, overrideReason: '',
    identityVerified: false, agreementSigned: false, paymentCleared: false, acknowledgement: false, acknowledgementNotes: '', confirmedBy: 'Property Manager',
    electricityReading: 0, waterReading: 0, meterDate: new Date().toISOString().slice(0, 10), meterNotes: '',
  });
  const [docChecks, setDocChecks] = useState(documents.map((name) => ({ name, type: name, submitted: false, status: 'Pending', verifiedBy: '', date: '', remarks: '' })));
  const [checklist, setChecklist] = useState(createChecklist(HANDOVER_ITEMS));
  const [inventory, setInventory] = useState([
    { name: 'Mattress', issuedQuantity: 1, quantity: 1, returnedQuantity: 0, condition: 'Good', remarks: '' },
    { name: 'Pillow', issuedQuantity: 1, quantity: 1, returnedQuantity: 0, condition: 'Good', remarks: '' },
    { name: 'Bedsheet', issuedQuantity: 1, quantity: 1, returnedQuantity: 0, condition: 'Good', remarks: '' },
  ]);
  const [keys, setKeys] = useState({ roomKey: true, cupboardKey: false, accessCard: false, count: 1, cardNumber: '', notes: '' });
  const selectedBooking = bookings.find((booking) => booking.id === form.bookingId);
  const selectedResident = residents.find((resident) => resident.id === (selectedBooking?.residentId || form.residentId));
  const reservation = reservations.find((item) => item.bookingId === selectedBooking?.id && ['Active', 'Confirmed'].includes(item.status));
  const eligibleBookings = bookings.filter((booking) => ['Pending', 'Reserved', 'Confirmed'].includes(booking.status) && reservations.some((item) => item.bookingId === booking.id && ['Active', 'Confirmed'].includes(item.status)));
  const directBed = domain.beds.find((item) => item.id === form.directBedId);
  const hierarchy = reservation ? { propertyId: reservation.propertyId, buildingId: reservation.buildingId, floorId: reservation.floorId, roomId: reservation.roomId, bedId: reservation.bedId } : directBed ? { propertyId: directBed.propertyId, buildingId: directBed.buildingId, floorId: directBed.floorId, roomId: directBed.roomId, bedId: directBed.id } : {};
  const bed = domain.beds.find((item) => item.id === hierarchy.bedId);
  const complete = () => {
    const requiredDocs = ['Aadhaar Card', 'Photograph'];
    if (requiredDocs.some((name) => !docChecks.find((item) => item.name === name && item.submitted && item.status === 'Verified'))) return toast.error('Required document verification is incomplete.');
    if (checklist.some((item) => !item.condition)) return toast.error('Complete all handover checklist ratings.');
    const result = completeCheckIn({
      checkIn: {
        ...hierarchy,
        bookingId: selectedBooking?.id ?? '',
        residentId: selectedResident?.id ?? '',
        residentName: selectedResident?.fullName ?? selectedBooking?.residentName ?? '',
        checkInDate: form.checkInDate,
        checkInTime: form.checkInTime,
        expectedCheckOutDate: form.expectedCheckOutDate,
        handledBy: form.staff,
        identityVerified: form.identityVerified,
        agreementSigned: form.agreementSigned,
        paymentCleared: form.paymentCleared,
        welcomeKitIssued: true,
        advanceReceived: selectedBooking?.amountPaid ?? 0,
        securityDepositReceived: selectedBooking?.securityDeposit ?? 0,
        notes: `${form.notes}${form.override ? ` Override: ${form.overrideReason}` : ''}`,
        status: 'Completed',
      },
      inspection: {
        residentName: selectedResident?.fullName ?? selectedBooking?.residentName,
        inspectionDate: form.checkInDate,
        inspectedBy: form.staff,
        overallCondition: 'Good',
        roomCondition: 'Good',
        furnitureCondition: 'Good',
        electricalCondition: 'Good',
        plumbingCondition: 'Good',
        cleanlinessCondition: 'Good',
        items: checklist.map((item, index) => ({ id: `checkin-item-${index}`, area: item.name, condition: 'Good', damageFound: item.condition === 'Damaged', estimatedCost: 0, notes: `${item.condition}: ${item.remarks}` })),
        damageCost: 0,
        notes: form.notes,
      },
      keyHandovers: Object.entries(keys).filter(([key, value]) => ['roomKey', 'cupboardKey', 'accessCard'].includes(key) && value).map(([key]) => ({ keyCode: key === 'accessCard' ? keys.cardNumber || 'ACCESS-01' : `${key}-${form.checkInDate}`, keyType: key === 'roomKey' ? 'Room' : key === 'cupboardKey' ? 'Wardrobe' : 'Main Door', quantity: 1, status: 'Handed Over', handoverDate: form.checkInDate, handoverTime: form.checkInTime, handledBy: form.staff, notes: keys.notes })),
      meterReadings: [{ meterId: 'ELEC-ROOM', meterType: 'Electricity', previousReading: 0, currentReading: Number(form.electricityReading), unitsConsumed: Number(form.electricityReading), unitRate: 0, amount: 0, readingDate: form.meterDate, recordedBy: form.staff, notes: form.meterNotes }, { meterId: 'WATER-ROOM', meterType: 'Water', previousReading: 0, currentReading: Number(form.waterReading), unitsConsumed: Number(form.waterReading), unitRate: 0, amount: 0, readingDate: form.meterDate, recordedBy: form.staff, notes: form.meterNotes }],
      inventoryHandover: inventory,
      monthlyRent: bed?.monthlyRent ?? 0,
      securityDeposit: bed?.securityDeposit ?? 0,
      documents: docChecks,
      acknowledgement: form.acknowledgement ? { notes: form.acknowledgementNotes, confirmedBy: form.confirmedBy, date: form.checkInDate } : null,
    });
    if (!result.ok) return toast.error('Check-in could not be completed', { description: result.error });
    setConfirm(false);
    toast.success('Check-in completed');
    navigate(`/check-in-out/check-in/${result.data.checkIn.id}`);
  };
  const saveDraft = () => {
    if (!selectedResident || !hierarchy.bedId) return toast.error('Select a booking or resident and bed first.');
    const result = useCheckInOutStore.getState().addCheckIn({
      ...hierarchy,
      residentId: selectedResident.id,
      residentName: selectedResident.fullName,
      bookingId: selectedBooking?.id ?? '',
      reservationId: reservation?.id ?? '',
      allocationId: '',
      checkInDate: form.checkInDate,
      checkInTime: form.checkInTime,
      expectedCheckOutDate: form.expectedCheckOutDate,
      handledBy: form.staff,
      status: 'Scheduled',
      identityVerified: form.identityVerified,
      agreementSigned: form.agreementSigned,
      paymentCleared: form.paymentCleared,
      welcomeKitIssued: false,
      advanceReceived: selectedBooking?.amountPaid ?? 0,
      securityDepositReceived: selectedBooking?.securityDeposit ?? 0,
      notes: form.notes,
    });
    if (!result.ok) return toast.error(result.error);
    toast.success('Check-in draft saved');
    navigate(`/check-in-out/check-in/${result.data.id}`);
  };
  return <><form className="space-y-6" noValidate onSubmit={(event) => event.preventDefault()}><FormSection number="A" title="Resident / Booking Selection"><FormField as={Select} label="Selection Type" onChange={(event) => setForm((value) => ({ ...value, selectionType: event.target.value, bookingId: '', residentId: '', directBedId: '' }))} value={form.selectionType}><option value="booking">Confirmed Booking</option><option value="resident">Existing Resident</option></FormField>{form.selectionType === 'booking' ? <FormField as={Select} className="sm:col-span-2" label="Confirmed Booking" onChange={(event) => setForm((value) => ({ ...value, bookingId: event.target.value }))} value={form.bookingId}><option value="">Select booking</option>{eligibleBookings.map((booking) => <option key={booking.id} value={booking.id}>{booking.id} · {booking.residentName} · Room {domain.rooms.find((room) => room.id === booking.roomId)?.number}</option>)}</FormField> : <><FormField as={Select} label="Existing Resident" onChange={(event) => setForm((value) => ({ ...value, residentId: event.target.value }))} value={form.residentId}><option value="">Select resident</option>{residents.filter((resident) => !useRoomManagementStore.getState().getActiveAllocationForResident(resident.id) && !['Blacklisted', 'Inactive'].includes(resident.status)).map((resident) => <option key={resident.id} value={resident.id}>{resident.fullName} · {resident.residentId}</option>)}</FormField><FormField as={Select} label="Available Bed" onChange={(event) => setForm((value) => ({ ...value, directBedId: event.target.value }))} value={form.directBedId ?? ''}><option value="">Select available bed</option>{domain.beds.filter((bed) => bed.status === 'Available').map((bed) => <option key={bed.id} value={bed.id}>{bed.propertyName} · {bed.buildingName} · Room {bed.roomNumber} / Bed {bed.number}</option>)}</FormField></>}</FormSection><FormSection number="B" title="Personal Information"><dl className="grid gap-4 sm:col-span-2 sm:grid-cols-3 text-sm">{[['Resident', selectedResident?.fullName ?? selectedBooking?.residentName], ['Resident ID', selectedResident?.residentId ?? 'Created at check-in'], ['Mobile', selectedResident?.mobile ?? selectedBooking?.residentPhone], ['Email', selectedResident?.email], ['Gender', selectedResident?.gender], ['Guardian', selectedResident?.guardianName], ['Emergency', selectedResident?.emergencyMobile]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value || '—'}</dd></div>)}</dl></FormSection><FormSection number="C" title="Property & Room Details"><dl className="grid gap-4 sm:col-span-2 sm:grid-cols-3 text-sm">{[['Property', domain.properties.find((item) => item.id === hierarchy.propertyId)?.name], ['Building', domain.buildings.find((item) => item.id === hierarchy.buildingId)?.name], ['Floor', domain.floors.find((item) => item.id === hierarchy.floorId)?.name], ['Room', domain.rooms.find((item) => item.id === hierarchy.roomId)?.number], ['Bed', bed?.number], ['Bed type', bed?.type], ['Monthly rent', bed?.monthlyRent], ['Deposit', bed?.securityDeposit], ['Booking', selectedBooking?.id]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value ?? '—'}</dd></div>)}</dl></FormSection><FormSection number="D" title="Check-in Date & Time"><Input aria-label="Actual check-in date" onChange={(event) => setForm({ ...form, checkInDate: event.target.value })} type="date" value={form.checkInDate} /><Input aria-label="Actual check-in time" onChange={(event) => setForm({ ...form, checkInTime: event.target.value })} type="time" value={form.checkInTime} /><Input aria-label="Expected check-out date" onChange={(event) => setForm({ ...form, expectedCheckOutDate: event.target.value })} type="date" value={form.expectedCheckOutDate} /><Input aria-label="Check-in staff" onChange={(event) => setForm({ ...form, staff: event.target.value })} placeholder="Check-in staff" value={form.staff} /><Input aria-label="Property manager" onChange={(event) => setForm({ ...form, manager: event.target.value })} value={form.manager} /><Textarea className="sm:col-span-2" aria-label="Check-in notes" onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Additional notes" value={form.notes} /><label className="text-sm sm:col-span-2"><input checked={form.override} className="mr-2 size-4 accent-primary" onChange={(event) => setForm({ ...form, override: event.target.checked })} type="checkbox" />Authorized date override</label>{form.override ? <Textarea className="sm:col-span-2" aria-label="Override reason" onChange={(event) => setForm({ ...form, overrideReason: event.target.value })} placeholder="Override reason" value={form.overrideReason} /> : null}</FormSection><FormSection number="E" title="Document Verification"><div className="space-y-3 sm:col-span-2">{docChecks.map((doc, index) => <div className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-4" key={doc.name}><span className="self-center text-sm font-medium\">{doc.name}</span><label className="flex items-center gap-2 text-sm"><input checked={doc.submitted} className="size-4 accent-primary" onChange={(event) => setDocChecks((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, submitted: event.target.checked } : item))} type="checkbox" />Submitted</label><Select aria-label={`${doc.name} verification`} onChange={(event) => setDocChecks((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, status: event.target.value } : item))} value={doc.status}><option>Pending</option><option>Verified</option><option>Rejected</option></Select><Input aria-label={`${doc.name} remarks`} onChange={(event) => setDocChecks((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, remarks: event.target.value } : item))} placeholder="Verification remarks" value={doc.remarks} /></div>)}</div><label className="text-sm"><input checked={form.identityVerified} className="mr-2 size-4 accent-primary" onChange={(event) => setForm({ ...form, identityVerified: event.target.checked })} type="checkbox" />Identity verified</label><label className="text-sm"><input checked={form.agreementSigned} className="mr-2 size-4 accent-primary" onChange={(event) => setForm({ ...form, agreementSigned: event.target.checked })} type="checkbox" />Agreement signed</label><label className="text-sm"><input checked={form.paymentCleared} className="mr-2 size-4 accent-primary" onChange={(event) => setForm({ ...form, paymentCleared: event.target.checked })} type="checkbox" />Payment cleared</label></FormSection><FormSection number="F" title="Room Handover Checklist"><InspectionChecklist items={checklist} onChange={setChecklist} options={['Good', 'Needs Attention', 'Damaged', 'Not Available']} /></FormSection><FormSection number="G" title="Inventory Handover"><InventoryRows onChange={setInventory} rows={inventory} /></FormSection><FormSection number="H" title="Keys & Access"><KeyAccessFields onChange={setKeys} value={keys} /></FormSection><FormSection number="I" title="Meter Readings"><Input aria-label="Electricity meter reading" min="0" onChange={(event) => setForm({ ...form, electricityReading: Number(event.target.value) })} placeholder="Electricity reading" type="number" value={form.electricityReading} /><Input aria-label="Water meter reading" min="0" onChange={(event) => setForm({ ...form, waterReading: Number(event.target.value) })} placeholder="Water reading" type="number" value={form.waterReading} /><Input aria-label="Meter reading date" onChange={(event) => setForm({ ...form, meterDate: event.target.value })} type="date" value={form.meterDate} /><Textarea className="sm:col-span-2" aria-label="Meter notes" onChange={(event) => setForm({ ...form, meterNotes: event.target.value })} placeholder="Meter notes" value={form.meterNotes} /></FormSection><FormSection number="J" title="Resident Acknowledgement"><label className="text-sm sm:col-span-2"><input checked={form.acknowledgement} className="mr-2 size-4 accent-primary" onChange={(event) => setForm({ ...form, acknowledgement: event.target.checked })} type="checkbox" />Resident acknowledgement confirmed</label><Textarea className="sm:col-span-2" aria-label="Acknowledgement notes" onChange={(event) => setForm({ ...form, acknowledgementNotes: event.target.value })} placeholder="Typed acknowledgement notes" value={form.acknowledgementNotes} /></FormSection><Card className="flex flex-wrap justify-end gap-2 p-4"><Button onClick={() => navigate('/check-in-out/check-ins')} type="button" variant="ghost">Cancel</Button>  <Button onClick={saveDraft} type="button" variant="secondary">Save Draft</Button><Button onClick={() => setConfirm(true)} type="button">Complete Check-in</Button></Card></form><ConfirmDialog description="Verify the selected booking, resident, bed, required documents and handover data before completing check-in." onConfirm={complete} onOpenChange={setConfirm} open={confirm} title="Complete check-in?" confirmLabel="Complete Check-in" /></>;
}
