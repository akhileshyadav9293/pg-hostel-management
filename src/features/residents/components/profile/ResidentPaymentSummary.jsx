import { Banknote, CalendarDays, IndianRupee, Landmark } from 'lucide-react';

import { StatCard } from '@/components/common/StatCard';
import { EmptyState } from '@/components/common/EmptyState';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

export function ResidentPaymentSummary({ resident }) {
  return <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard icon={IndianRupee} title="Monthly Rent" value={formatCurrency(resident.monthlyRent ?? 0)} /><StatCard icon={Landmark} title="Security Deposit" value={formatCurrency(resident.securityDeposit ?? 0)} /><StatCard icon={Banknote} title="Booking Amount" value={formatCurrency(resident.bookingAmount ?? 0)} /><StatCard icon={CalendarDays} title="Rent Due Date" value={`${resident.rentDueDate ?? 5}th of month`} /></div><Card><EmptyState description="Rent collection and payment transactions will be connected in the upcoming Billing and Payments modules." icon={IndianRupee} title="Payment integration pending" /></Card></div>;
}
