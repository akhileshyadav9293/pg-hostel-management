import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

export const HANDOVER_ITEMS = [
  'Room Cleanliness', 'Bed Condition', 'Mattress Condition', 'Pillow Condition', 'Bedsheet Condition',
  'Fan Condition', 'Light Condition', 'Switches', 'Bathroom Condition', 'Tap / Shower', 'Door Lock',
  'Window Condition', 'Cupboard', 'Table / Chair', 'Dustbin', 'Electrical Fixtures',
];
export const CHECKOUT_ITEMS = [
  'Room Walls', 'Floor', 'Ceiling', 'Door', 'Door Lock', 'Window', 'Fan', 'Lights', 'Switches',
  'Electrical Fixtures', 'Bathroom', 'Wash Basin', 'Tap / Shower', 'Bed Frame', 'Mattress', 'Pillow',
  'Cupboard', 'Table / Chair', 'Other Fixtures',
];

export function createChecklist(items) {
  return items.map((name) => ({ name, condition: 'Good', remarks: '' }));
}

export function InspectionChecklist({ items, onChange, options = ['Good', 'Needs Attention', 'Damaged', 'Not Available'], allowAdd = true }) {
  const update = (index, field, value) => onChange(items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item));
  return (
    <div className="space-y-3 sm:col-span-2">
      {items.map((item, index) => <div className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[1.2fr_0.8fr_1.5fr_auto]" key={`${item.name}-${index}`}><span className="self-center text-sm font-medium">{item.name}</span><Select aria-label={`${item.name} condition`} onChange={(event) => update(index, 'condition', event.target.value)} value={item.condition}>{options.map((option) => <option key={option}>{option}</option>)}</Select><Input aria-label={`${item.name} remarks`} onChange={(event) => update(index, 'remarks', event.target.value)} placeholder="Remarks" value={item.remarks ?? ''} /><Button aria-label={`Remove ${item.name}`} onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))} size="icon" variant="ghost"><Trash2 /></Button></div>)}
      {allowAdd ? <Button onClick={() => onChange([...items, { name: `Additional Item ${items.length + 1}`, condition: options[0], remarks: '' }])} size="sm" type="button" variant="secondary"><Plus />Add checklist item</Button> : null}
    </div>
  );
}
