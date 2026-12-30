import { Bell, CalendarDays, CircleHelp, CreditCard, MapPin, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { usePaymentDomain } from '@/features/payments/hooks/usePaymentDomain';
import { formatCurrency } from '@/features/dashboard/utils/formatters';
import { useResidents } from '@/features/residents/hooks/useResidents';
import { formatDate } from '@/utils/date';

function useResidentAccount() {
  const { residents, roomDomain } = useResidents();
  const domain = usePaymentDomain();
  const email =
    window.sessionStorage.getItem('hpm-user-email') ??
    window.localStorage.getItem('hpm-user-email') ??
    '';
  const resident = residents.find(
    (item) => item.email?.toLowerCase() === email.toLowerCase(),
  );
  const property = roomDomain.properties.find(
    (item) => item.id === resident?.propertyId,
  );
  const room = roomDomain.rooms.find((item) => item.id === resident?.roomId);
  const invoices = resident
    ? domain.invoices
        .filter(
          (invoice) =>
            invoice.residentId === resident.id &&
            invoice.balance > 0 &&
            !['Draft', 'Cancelled', 'Voided', 'Paid'].includes(invoice.status),
        )
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    : [];
  const payments = resident
    ? domain.payments
        .filter((payment) => payment.residentId === resident.id)
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
    : [];

  return { email, resident, property, room, invoices, payments };
}

function ResidentProfilePrompt({ email }) {
  return (
    <Card className="mx-auto max-w-2xl border-primary/15 bg-gradient-to-br from-card to-primary/[0.06] p-6 sm:p-8">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <CircleHelp className="size-6" />
      </div>
      <h2 className="mt-5 text-lg font-semibold">No resident profile linked</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        This demo account ({email || 'no email'}) does not match a resident record yet.
        Try the sample resident email below to preview the portal.
      </p>
      <p className="mt-3 rounded-lg bg-muted px-3 py-2 font-mono text-xs">
        aarav.jain.1@resident.demo
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button asChild variant="secondary">
          <Link to="/complaints">Raise a complaint</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/notifications">View notifications</Link>
        </Button>
      </div>
    </Card>
  );
}

export function ResidentPortalPage() {
  const account = useResidentAccount();

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      <PageHeader
        description="Your stay, payments, and support in one place."
        title={`Welcome${account.resident ? `, ${account.resident.fullName.split(' ')[0]}` : ''}`}
      />
      {!account.resident ? (
        <ResidentProfilePrompt email={account.email} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <ResidentSummaryCard
              icon={MapPin}
              label="Current property"
              value={account.property?.name ?? 'Property not assigned'}
            />
            <ResidentSummaryCard
              icon={Wallet}
              label="Outstanding balance"
              value={formatCurrency(
                account.invoices.reduce((sum, invoice) => sum + invoice.balance, 0),
              )}
            />
            <ResidentSummaryCard
              icon={CalendarDays}
              label="Expected check-out"
              value={
                account.resident.expectedCheckOutDate
                  ? formatDate(account.resident.expectedCheckOutDate)
                  : 'Not scheduled'
              }
            />
          </div>

          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold">My stay</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Resident ID {account.resident.residentId}
                </p>
              </div>
              <StatusBadge status={account.resident.status} />
            </div>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Property', account.property?.name],
                ['Room', account.room?.number],
                ['Monthly rent', formatCurrency(account.resident.monthlyRent ?? 0)],
                ['Check-in date', account.resident.checkInDate ? formatDate(account.resident.checkInDate) : '—'],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-1 font-medium">{value || '—'}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <ResidentPayments account={account} />

          <div className="grid gap-3 sm:grid-cols-2">
            <Button asChild variant="secondary">
              <Link to="/complaints"><CircleHelp />Get support</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link to="/notifications"><Bell />View notifications</Link>
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export function ResidentPaymentsPage() {
  const account = useResidentAccount();

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      <PageHeader
        actions={
          <Button asChild variant="secondary">
            <Link to="/resident-portal"><MapPin />Back to my stay</Link>
          </Button>
        }
        description="Your outstanding invoices and recorded payments."
        title="My payments"
      />
      {!account.resident ? (
        <ResidentProfilePrompt email={account.email} />
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <CreditCard className="size-4 text-primary" /> Outstanding invoices
            </h2>
            {account.invoices.length ? account.invoices.map((invoice) => (
              <div className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-0" key={invoice.id}>
                <div>
                  <p className="text-sm font-medium">{invoice.invoiceNumber}</p>
                  <p className="text-xs text-muted-foreground">Due {formatDate(invoice.dueDate)}</p>
                </div>
                <p className="text-sm font-semibold">{formatCurrency(invoice.balance)}</p>
              </div>
            )) : <p className="py-3 text-sm text-muted-foreground">You have no outstanding invoices.</p>}
          </Card>
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <Wallet className="size-4 text-primary" /> Recent payments
            </h2>
            {account.payments.length ? account.payments.slice(0, 8).map((payment) => (
              <div className="flex items-center justify-between gap-3 border-t border-border py-3 first:border-0" key={payment.id}>
                <div>
                  <p className="text-sm font-medium">{payment.category}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(payment.paymentDate)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">{formatCurrency(payment.amount)}</p>
                  <p className="text-xs text-muted-foreground">{payment.status}</p>
                </div>
              </div>
            )) : <p className="py-3 text-sm text-muted-foreground">No payments recorded yet.</p>}
          </Card>
        </div>
      )}
    </div>
  );
}

function ResidentPayments({ account }) {
  const outstanding = account.invoices.reduce(
    (sum, invoice) => sum + invoice.balance,
    0,
  );

  return (
    <Card className="flex flex-wrap items-center justify-between gap-4 border-primary/15 bg-primary/[0.035] p-5">
      <div>
        <p className="text-sm font-semibold">Payments</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Outstanding balance: {formatCurrency(outstanding)}
        </p>
      </div>
      <Button asChild>
        <Link to="/resident-portal/payments"><CreditCard />View payments</Link>
      </Button>
    </Card>
  );
}

function ResidentSummaryCard({ icon: Icon, label, value }) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 truncate text-sm font-semibold">{value}</p>
      </div>
    </Card>
  );
}
