import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

export function InventoryRows({ rows, onChange, returns = false }) {
  const update = (index, field, value) => onChange(rows.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row));
  return (
    <div className="space-y-3 sm:col-span-2">
      {rows.map((row, index) => <div className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[1.4fr_0.6fr_0.8fr_1fr_auto]" key={`${row.name}-${index}`}><Input aria-label={`Item ${index + 1} name`} onChange={(event) => update(index, 'name', event.target.value)} placeholder="Item name" value={row.name} /><Input aria-label={`${row.name || 'Item'} issued quantity`} min="0" onChange={(event) => update(index, 'issuedQuantity', Number(event.target.value))} placeholder="Issued" type="number" value={row.issuedQuantity} /><Input aria-label={`${row.name || 'Item'} returned quantity`} min="0" onChange={(event) => update(index, 'returnedQuantity', Number(event.target.value))} placeholder={returns ? 'Returned' : 'Qty'} type="number" value={returns ? row.returnedQuantity : row.quantity ?? row.issuedQuantity} /><Select aria-label={`${row.name || 'Item'} condition`} onChange={(event) => update(index, 'condition', event.target.value)} value={row.condition}><option>Good</option><option>Fair</option><option>Damaged</option><option>Missing</option></Select><Button aria-label={`Remove ${row.name}`} onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index))} size="icon" variant="ghost"><Trash2 /></Button><Input aria-label={`${row.name || 'Item'} remarks`} className="sm:col-span-4" onChange={(event) => update(index, 'remarks', event.target.value)} placeholder="Remarks / missing items" value={row.remarks ?? ''} /></div>)}
      <Button onClick={() => onChange([...rows, { name: '', issuedQuantity: 1, quantity: 1, returnedQuantity: 0, condition: 'Good', remarks: '' }])} size="sm" type="button" variant="secondary"><Plus />Add item</Button>
    </div>
  );
}
