import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';

import { useResidentStore } from '../store/residentStore';

export function CheckoutDialog({ resident, open, onOpenChange }) {
  const releaseBed = useResidentStore((state) => state.releaseBed);
  const addResidentActivity = useResidentStore((state) => state.addResidentActivity);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const submit = () => {
    const result = releaseBed(resident.id, date);
    if (!result.ok) return toast.error('Checkout failed', { description: result.error });
    addResidentActivity(resident.id, { title: 'Check-out recorded', description: reason || 'Resident checked out and bed was released.', type: 'released' });
    toast.success('Resident checked out');
    onOpenChange(false);
  };
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogTitle className="text-lg font-semibold">Check out resident</DialogTitle><DialogDescription className="mt-1 text-sm text-muted-foreground">This releases the active bed and preserves allocation history.</DialogDescription><div className="mt-5 space-y-4"><label className="block text-sm font-medium">Checkout date<Input className="mt-2" onChange={(event) => setDate(event.target.value)} type="date" value={date} /></label><label className="block text-sm font-medium">Checkout reason<Textarea className="mt-2" onChange={(event) => setReason(event.target.value)} placeholder="Reason for checkout" value={reason} /></label></div><div className="mt-5 flex justify-end gap-2"><Button onClick={() => onOpenChange(false)} variant="secondary">Cancel</Button><Button onClick={submit}>Check out</Button></div></DialogContent></Dialog>;
}
