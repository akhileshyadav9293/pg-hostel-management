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
import { useRoomManagementStore } from '@/features/rooms/store/roomManagementStore';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { finalizeCheckout } from '../services/checkInOutWorkflowService';
import { useOperationsData } from '../hooks/useOperationsData';
import { CHECKOUT_ITEMS, InspectionChecklist, createChecklist } from './InspectionChecklist';
import { InventoryRows } from './InventoryRows';
import { KeyAccessFields } from './KeyAccessFields';

export function CheckOutForm() {
  const navigate = useNavigate();
  const data = useOperationsData();
  const [confirm, setConfirm] = useState(false);
  const eligible = data.residents.filter((resident) => useRoomManagementStore.getState().getActiveAllocationForResident(resident.id));
  const [residentId, setResidentId] = useState('');
  const [form, setForm] = useState({ requestDate: new Date().toISOString().slice(0, 10), expectedDate: '', actualDate: new Date().toISOString().slice(0, 10), actualTime: '10:00', reason: 'Personal Reason', noticeDate: '', noticeDays: 0, staff: 'Property Manager', manager: 'Aarav Mehta', notes: '', approved: false, approvedBy: '', approvalDate: '', finalNotes: '', damageAmount: 0, electricityReading: 0, waterReading: 0, meterDate: new Date().toISOString().slice(0, 10), meterNotes: '' });
  const [checklist, setChecklist] = useState(createChecklist(CHECKOUT_ITEMS));
  const [inventory, setInventory] = useState([{ name: 'Mattress', issuedQuantity: 1, quantity: 1, returnedQuantity: 1, condition: 'Good', remarks: '' }, { name: 'Pillow', issuedQuantity: 1, quantity: 1, returnedQuantity: 1, condition: 'Good', remarks: '' }, { name: 'Room Key', issuedQuantity: 1, quantity: 1, returnedQuantity: 1, condition: 'Good', remarks: '' }]);
  const [keys, setKeys] = useState({ roomKey: true, cupboardKey: false, accessCard: false, count: 1, cardNumber: '', notes: '' });
  const resident = eligible.find((item) => item.id === residentId);
  const allocation = useRoomManagementStore.getState().getActiveAllocationForResident(residentId);
  const checkIn = data.checkIns.find((item) => item.residentId === residentId && item.status === 'Completed');
  const initialMeter = useCheckInOutStore.getState().meterReadings.filter((item) => item.checkInId === checkIn?.id).at(-1);
  const finalize = () => {
    if (!resident || !allocation) return toast.error('Select a resident with an active allocation.');
    if (inventory.some((item) => Number(item.returnedQuantity) > Number(item.issuedQuantity))) return toast.error('Returned inventory cannot exceed issued quantity.');
    if (!form.approved) return toast.error('Manager approval is required to finalize checkout.');
    const result = finalizeCheckout({
      checkOut: {
        residentId: resident.id,
        residentName: resident.fullName,
        propertyId: allocation.propertyId,
        buildingId: allocation.buildingId,
        floorId: allocation.floorId,
        roomId: allocation.roomId,
        bedId: allocation.bedId,
        allocationId: allocation.id,
        checkInId: checkIn?.id ?? '',
        noticeDate: form.noticeDate,
        expectedCheckOutDate: form.expectedDate,
        checkOutDate: form.actualDate,
        checkOutTime: form.actualTime,
        reason: form.reason === 'Personal Reason' ? 'Personal' : form.reason === 'Financial Reason' ? 'Personal' : 'Other',
        handledBy: form.staff,
        status: 'Completed',
        forwardingAddress: '',
        dues: 0,
        deductions: Number(form.damageAmount),
        refundAmount: 0,
        finalSettlementAmount: 0,
        inventoryReturned: true,
        keysReturned: true,
        meterReadingRecorded: true,
        notes: `${form.notes} Manager approval: ${form.approvedBy}. ${form.finalNotes}`,
      },
      inspection: {
        inspectionDate: form.actualDate,
        inspectedBy: form.staff,
        overallCondition: checklist.some((item) => item.condition === 'Damaged' || item.condition === 'Missing') ? 'Poor' : 'Good',
        roomCondition: 'Good',
        furnitureCondition: 'Good',
        electricalCondition: 'Good',
        plumbingCondition: 'Good',
        cleanlinessCondition: 'Good',
        damageCost: Number(form.damageAmount),
        items: checklist.map((item, index) => ({ id: `checkout-item-${index}`, area: item.name, condition: item.condition === 'Missing' ? 'Damaged' : item.condition === 'Needs Repair' ? 'Fair' : item.condition, damageFound: ['Damaged', 'Missing', 'Needs Repair'].includes(item.condition), estimatedCost: ['Damaged', 'Missing', 'Needs Repair'].includes(item.condition) ? Number(form.damageAmount) / checklist.length : 0, notes: item.remarks })),
        notes: form.finalNotes,
      },
      inventoryReturns: inventory.map((item, index) => ({ inventoryItemId: `handover-item-${index}`, itemName: item.name, category: 'Other', quantityIssued: Number(item.issuedQuantity), quantityReturned: Number(item.returnedQuantity), condition: Number(item.returnedQuantity) < Number(item.issuedQuantity) ? 'Missing' : item.condition, damageAmount: item.condition === 'Damaged' ? Number(form.damageAmount) / inventory.length : 0, notes: item.remarks })),
      keyHandovers: Object.entries(keys).filter(([key, value]) => ['roomKey', 'cupboardKey', 'accessCard'].includes(key) && value).map(([key]) => ({ keyCode: key === 'accessCard' ? keys.cardNumber || 'ACCESS-01' : `${key}-${form.actualDate}`, keyType: key === 'roomKey' ? 'Room' : key === 'cupboardKey' ? 'Wardrobe' : 'Main Door', direction: 'Returned', quantity: 1, status: 'Handed Over', handoverDate: form.actualDate, handoverTime: form.actualTime, handledBy: form.staff, notes: keys.notes })),
      meterReadings: [{ meterId: 'ELEC-ROOM', meterType: 'Electricity', previousReading: initialMeter?.currentReading ?? 0, currentReading: Number(form.electricityReading), unitsConsumed: Number(form.electricityReading) - Number(initialMeter?.currentReading ?? 0), unitRate: 0, amount: 0, readingDate: form.meterDate, recordedBy: form.staff, notes: form.meterNotes }, { meterId: 'WATER-ROOM', meterType: 'Water', previousReading: 0, currentReading: Number(form.waterReading), unitsConsumed: Number(form.waterReading), unitRate: 0, amount: 0, readingDate: form.meterDate, recordedBy: form.staff, notes: form.meterNotes }],
    });
    if (!result.ok) return toast.error('Checkout could not be finalized', { description: result.error });
    setConfirm(false);
    toast.success('Checkout finalized and bed released');
    navigate(`/check-in-out/check-out/${result.data.checkOut.id}`);
  };
  const saveDraft = () => {
    if (!resident || !allocation) return toast.error('Select an active resident first.');
    const result = useCheckInOutStore.getState().addCheckOut({
      residentId: resident.id,
      residentName: resident.fullName,
      propertyId: allocation.propertyId,
      buildingId: allocation.buildingId,
      floorId: allocation.floorId,
      roomId: allocation.roomId,
      bedId: allocation.bedId,
      allocationId: allocation.id,
      checkInId: checkIn?.id ?? '',
      noticeDate: form.noticeDate,
      expectedCheckOutDate: form.expectedDate,
      checkOutDate: form.actualDate,
      checkOutTime: form.actualTime,
      reason: form.reason === 'Personal Reason' ? 'Personal' : 'Other',
      handledBy: form.staff,
      status: 'Scheduled',
      inspectionId: '',
      forwardingAddress: '',
      dues: 0,
      deductions: 0,
      refundAmount: 0,
      finalSettlementAmount: 0,
      inventoryReturned: false,
      keysReturned: false,
      meterReadingRecorded: false,
      notes: form.notes,
    });
    if (!result.ok) return toast.error(result.error);
    toast.success('Checkout draft saved');
    navigate(`/check-in-out/check-out/${result.data.id}`);
  };
  return <><form className="space-y-6" onSubmit={(event) => event.preventDefault()}><FormSection number="A" title="Resident Selection"><FormField as={Select} className="sm:col-span-2" label="Active Resident" value={residentId} onChange={(event) => setResidentId(event.target.value)}><option value="">Select resident</option>{eligible.map((item) => <option key={item.id} value={item.id}>{item.fullName} · {item.residentId}</option>)}</FormField><dl className="grid gap-4 sm:col-span-2 sm:grid-cols-3 text-sm">{[['Resident ID', resident?.residentId], ['Property', data.roomDomain.properties.find((item) => item.id === allocation?.propertyId)?.name], ['Building', data.roomDomain.buildings.find((item) => item.id === allocation?.buildingId)?.name], ['Room', data.roomDomain.rooms.find((item) => item.id === allocation?.roomId)?.number], ['Bed', data.roomDomain.beds.find((item) => item.id === allocation?.bedId)?.number], ['Check-in', checkIn?.checkInDate], ['Monthly rent', formatCurrency(resident?.monthlyRent ?? 0)], ['Deposit', formatCurrency(resident?.securityDeposit ?? 0)]].map(([label, value]) => <div key={label}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value || '—'}</dd></div>)}</dl></FormSection><FormSection number="B" title="Checkout Information"><Input aria-label="Checkout request date" onChange={(event) => setForm({ ...form, requestDate: event.target.value })} type="date" value={form.requestDate} /><Input aria-label="Expected checkout date" onChange={(event) => setForm({ ...form, expectedDate: event.target.value })} type="date" value={form.expectedDate} /><Input aria-label="Actual checkout date" onChange={(event) => setForm({ ...form, actualDate: event.target.value })} type="date" value={form.actualDate} /><Input aria-label="Actual checkout time" onChange={(event) => setForm({ ...form, actualTime: event.target.value })} type="time" value={form.actualTime} /><Select aria-label="Checkout reason" onChange={(event) => setForm({ ...form, reason: event.target.value })} value={form.reason}>{['Personal Reason', 'Job Relocation', 'College Completed', 'Property Change', 'Financial Reason', 'Service Issue', 'Other'].map((item) => <option key={item}>{item}</option>)}</Select><Input aria-label="Notice start date" onChange={(event) => setForm({ ...form, noticeDate: event.target.value })} type="date" value={form.noticeDate} /><Textarea className="sm:col-span-2" aria-label="Checkout notes" onChange={(event) => setForm({ ...form, notes: event.target.value })} value={form.notes} /></FormSection><FormSection number="C" title="Room Inspection"><InspectionChecklist items={checklist} onChange={setChecklist} options={['Good', 'Damaged', 'Missing', 'Needs Repair', 'Not Applicable']} /><Input aria-label="Estimated damage amount" min="0" onChange={(event) => setForm({ ...form, damageAmount: Number(event.target.value) })} placeholder="Estimated damage amount" type="number" value={form.damageAmount} /></FormSection><FormSection number="D" title="Inventory Return"><InventoryRows onChange={setInventory} returns rows={inventory} /></FormSection><FormSection number="E" title="Keys & Access Return"><KeyAccessFields onChange={setKeys} prefix="return" value={keys} /></FormSection><FormSection number="F" title="Final Meter Readings"><p className="text-xs text-muted-foreground sm:col-span-2">Initial check-in reading: {initialMeter?.currentReading ?? '0'}</p><Input aria-label="Final electricity reading" min={initialMeter?.currentReading ?? 0} onChange={(event) => setForm({ ...form, electricityReading: Number(event.target.value) })} type="number" value={form.electricityReading} /><Input aria-label="Final water reading" min="0" onChange={(event) => setForm({ ...form, waterReading: Number(event.target.value) })} type="number" value={form.waterReading} /></FormSection><FormSection number="G" title="Outstanding Dues & Settlement"><Card className="p-4 sm:col-span-2"><dl className="grid grid-cols-2 gap-4 text-sm"><div><dt className="text-xs text-muted-foreground">Monthly rent</dt><dd className="font-medium">{formatCurrency(resident?.monthlyRent ?? 0)}</dd></div><div><dt className="text-xs text-muted-foreground">Damage estimate</dt><dd className="font-medium">{formatCurrency(form.damageAmount)}</dd></div><div><dt className="text-xs text-muted-foreground">Security deposit</dt><dd className="font-medium">{formatCurrency(resident?.securityDeposit ?? 0)}</dd></div><div><dt className="text-xs text-muted-foreground">Settlement status</dt><dd className="font-medium">Pending — future Billing/Payments module</dd></div></dl></Card></FormSection><FormSection number="I" title="Final Approval"><label className="text-sm sm:col-span-2"><input checked={form.approved} className="mr-2 size-4 accent-primary" onChange={(event) => setForm({ ...form, approved: event.target.checked })} type="checkbox" />Manager approval to finalize checkout</label><Input aria-label="Approved by" onChange={(event) => setForm({ ...form, approvedBy: event.target.value })} placeholder="Approved by" value={form.approvedBy} /><Input aria-label="Approval date" onChange={(event) => setForm({ ...form, approvalDate: event.target.value })} type="date" value={form.approvalDate} /><Textarea className="sm:col-span-2" aria-label="Final inspection notes" onChange={(event) => setForm({ ...form, finalNotes: event.target.value })} placeholder="Final inspection notes" value={form.finalNotes} /></FormSection><Card className="flex flex-wrap justify-end gap-2 p-4"><Button onClick={() => navigate('/check-in-out/check-outs')} type="button" variant="ghost">Cancel</Button>  <Button onClick={saveDraft} type="button" variant="secondary">Save Draft</Button><Button onClick={() => setConfirm(true)} type="button" variant="destructive">Finalize Checkout</Button></Card></form><ConfirmDialog description="Finalization closes the active allocation, marks the resident Checked Out, releases the bed and preserves all inspection/history records." onConfirm={finalize} onOpenChange={setConfirm} open={confirm} title="Finalize checkout?" destructive confirmLabel="Finalize Checkout" /></>;
}

import { useCheckInOutStore } from '../store/checkInOutStore';
