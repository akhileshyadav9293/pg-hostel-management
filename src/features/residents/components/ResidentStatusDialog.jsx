import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Select } from '@/components/ui/Select';

import { useResidentStore } from '../store/residentStore';
import { RESIDENT_STATUSES } from '../utils/residentConstants';

export function ResidentStatusDialog({ resident, open, onOpenChange, onCheckout }) {
  const updateStatus = useResidentStore((state) => state.setResidentStatus);
  const [status, setStatus] = useState(resident?.status ?? 'Active');
  useEffect(() => {
    if (open) setStatus(resident?.status ?? 'Active');
  }, [open, resident?.status]);
  const submit = () => {
    if (status === 'Checked Out') {
      onOpenChange(false);
      onCheckout();
      return;
    }
    const result = updateStatus(resident.id, status);
    if (!result.ok) return toast.error('Status could not be changed', { description: result.error });
    toast.success(`Resident marked ${status.toLowerCase()}`);
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogTitle className="text-lg font-semibold">Change Resident Status</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-muted-foreground">
          {status === 'Blacklisted' ? 'Blacklisting requires confirmation and prevents new allocations.' : 'Bed occupancy remains unchanged unless you explicitly check out or assign a bed.'}
        </DialogDescription>
        <label className="mt-5 block text-sm font-medium">New status<Select className="mt-2" onChange={(event) => setStatus(event.target.value)} value={status}>{RESIDENT_STATUSES.map((item) => <option key={item}>{item}</option>)}</Select></label>
        <div className="mt-5 flex justify-end gap-2"><Button onClick={() => onOpenChange(false)} variant="secondary">Cancel</Button><Button onClick={submit}>{status === 'Blacklisted' ? 'Confirm Blacklist' : 'Update Status'}</Button></div>
      </DialogContent>
    </Dialog>
  );
}
