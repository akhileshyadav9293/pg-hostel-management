import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';

const categories = ['Electricity', 'Water', 'Food / Mess', 'Laundry', 'Maintenance', 'Internet', 'Damage Charges', 'Custom Charges'];
const blank = (period, propertyId, residentId) => ({
  name: '', category: 'Maintenance', propertyId: propertyId || '', residentId: residentId || '',
  amount: 0, quantity: 1, unitPrice: 0, chargeDate: new Date().toISOString().slice(0, 10),
  periodStart: `${period}-01`, periodEnd: '', description: '', notes: '', frequency: 'One Time', taxable: false,
});

export function ChargeFormDialog({ open, onOpenChange, properties, residents, initial, onSubmit }) {
  const [values, setValues] = useState(blank(new Date().toISOString().slice(0, 7), properties[0]?.id, residents[0]?.id));
  useEffect(() => { if (open) setValues(initial ? { ...initial } : blank(new Date().toISOString().slice(0, 7), properties[0]?.id, residents[0]?.id)); }, [initial, open, properties, residents]);
  const update = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const submit = (event) => {
    event.preventDefault();
    if (!values.name.trim() || !values.propertyId || Number(values.unitPrice || values.amount) <= 0) return toast.error('Name, property and a positive charge amount are required.');
    const resident = residents.find((item) => item.id === values.residentId);
    const amount = Number(values.quantity || 1) * Number(values.unitPrice || values.amount || 0);
    onSubmit({
      ...values,
      residentName: resident?.fullName ?? '',
      chargeCode: `${String(values.category).toUpperCase().replaceAll(/[^A-Z0-9]/g, '-')}-${Date.now().toString().slice(-5)}`,
      amount,
      status: values.status ?? 'Pending',
      chargeDate: values.chargeDate,
      isRecurring: false,
      sourceType: 'Manual',
      description: values.description || values.name,
      notes: values.notes || '',
      periodStart: values.periodStart || '',
      periodEnd: values.periodEnd || values.periodStart || '',
    });
  };
  return <Dialog onOpenChange={onOpenChange} open={open}><DialogContent><DialogTitle>{initial ? 'Edit Additional Charge' : 'Add Additional Charge'}</DialogTitle><DialogDescription className="mt-1">Property-wide charges are stored separately and are not auto-assigned to residents.</DialogDescription><form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={submit}><Input aria-label="Charge name" onChange={(event) => update('name', event.target.value)} placeholder="Charge name" required value={values.name} /><Select aria-label="Charge category" onChange={(event) => update('category', event.target.value)} value={values.category}>{categories.map((item) => <option key={item}>{item}</option>)}</Select><Select aria-label="Property" onChange={(event) => update('propertyId', event.target.value)} value={values.propertyId}><option value="">Property</option>{properties.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select><Select aria-label="Resident" onChange={(event) => update('residentId', event.target.value)} value={values.residentId}><option value="">Property-wide only</option>{residents.map((item) => <option key={item.id} value={item.id}>{item.fullName}</option>)}</Select><Input aria-label="Quantity" min="0.01" onChange={(event) => update('quantity', Number(event.target.value))} step="0.01" type="number" value={values.quantity} /><Input aria-label="Unit price" min="0" onChange={(event) => update('unitPrice', Number(event.target.value))} step="0.01" type="number" value={values.unitPrice} /><Input aria-label="Charge date" onChange={(event) => update('chargeDate', event.target.value)} type="date" value={values.chargeDate} /><Input aria-label="Billing period start" onChange={(event) => update('periodStart', event.target.value)} type="date" value={values.periodStart} /><Select aria-label="Billing frequency" onChange={(event) => update('frequency', event.target.value)} value={values.frequency}>{['One Time', 'Monthly', 'Quarterly', 'Custom'].map((item) => <option key={item}>{item}</option>)}</Select><label className="flex items-center gap-2 text-sm"><input checked={values.taxable} onChange={(event) => update('taxable', event.target.checked)} type="checkbox" />Taxable</label><Textarea aria-label="Description" className="sm:col-span-2" onChange={(event) => update('description', event.target.value)} placeholder="Description" value={values.description} /><div className="flex justify-end gap-2 sm:col-span-2"><Button onClick={() => onOpenChange(false)} type="button" variant="ghost">Cancel</Button><Button type="submit">{initial ? 'Save Changes' : 'Add Charge'}</Button></div></form></DialogContent></Dialog>;
}
