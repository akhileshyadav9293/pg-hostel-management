import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';

import { useBookingStore } from '../store/bookingStore';

export function BookingCancellationDialog({ booking, open, onOpenChange }) {
  const cancel = useBookingStore((state) => state.cancelBooking);
  const refund = useBookingStore((state) => state.refundPayment);
  const payments = useBookingStore((state) => state.payments);
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState('');
  const submit = () => {
    if (!reason.trim()) return toast.error('Cancellation reason is required.');
    const result = cancel(booking.id, `${reason} Cancelled on ${date}.`);
    if (!result.ok) return toast.error(result.error);
    if (Number(amount) > 0) {
      const payment = payments.find((item) => item.bookingId === booking.id && ['Paid', 'Partially Refunded'].includes(item.status));
      if (payment) refund(payment.id, Math.min(Number(amount), payment.amount));
    }
    toast.success('Booking cancelled');
    onOpenChange(false);
  };
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogTitle className="text-lg font-semibold">Cancel Booking</DialogTitle><DialogDescription className="mt-1 text-sm text-muted-foreground">This releases the reserved bed and preserves payment history.</DialogDescription><div className="mt-5 space-y-4"><label className="block text-sm font-medium">Cancellation reason<Textarea className="mt-2" onChange={(event) => setReason(event.target.value)} value={reason} /></label><label className="block text-sm font-medium">Cancellation date<Input className="mt-2" onChange={(event) => setDate(event.target.value)} type="date" value={date} /></label><label className="block text-sm font-medium">Optional refund amount<Input className="mt-2" min="0" onChange={(event) => setAmount(event.target.value)} type="number" value={amount} /></label></div><div className="mt-5 flex justify-end gap-2"><Button onClick={() => onOpenChange(false)} variant="secondary">Keep Booking</Button><Button onClick={submit} variant="destructive">Cancel Booking</Button></div></DialogContent></Dialog>;
}
