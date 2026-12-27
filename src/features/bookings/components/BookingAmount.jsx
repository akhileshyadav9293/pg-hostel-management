import { Banknote, IndianRupee } from 'lucide-react';

import { StatCard } from '@/components/common/StatCard';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

import { bookingTotal } from '../utils/bookingHelpers';

export function BookingAmount({ booking }) {
  const final = bookingTotal(booking);
  return <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard icon={IndianRupee} title="Booking Amount" value={formatCurrency(booking.bookingAmount)} /><StatCard icon={Banknote} title="Final Amount" value={formatCurrency(final)} /><StatCard icon={Banknote} title="Amount Received" value={formatCurrency(booking.amountPaid)} /><StatCard icon={IndianRupee} title="Remaining" value={formatCurrency(Math.max(0, final - booking.amountPaid))} /></div><Card className="p-5"><dl className="grid grid-cols-2 gap-4 text-sm"><div><dt className="text-xs text-muted-foreground">Additional charges</dt><dd className="mt-1 font-medium">{formatCurrency(booking.additionalCharges)}</dd></div><div><dt className="text-xs text-muted-foreground">Discount</dt><dd className="mt-1 font-medium">{formatCurrency(booking.discount)}</dd></div><div><dt className="text-xs text-muted-foreground">Payment status</dt><dd className="mt-1 font-medium">{booking.paymentStatus}</dd></div><div><dt className="text-xs text-muted-foreground">Rent due date</dt><dd className="mt-1 font-medium">{booking.rentDueDate ?? 5}th of month</dd></div></dl></Card></div>;
}
