import { CalendarRange, FileText, HandCoins, IndianRupee, LayoutDashboard, ReceiptIndianRupee, Settings, WalletCards } from 'lucide-react';
import { NavLink } from 'react-router-dom';

import { cn } from '@/utils/cn';

const items = [
  ['Overview', '/billing', LayoutDashboard, true],
  ['Invoices', '/billing/invoices', FileText],
  ['Monthly Rent', '/billing/rent', CalendarRange],
  ['Recurring Charges', '/billing/recurring-charges', ReceiptIndianRupee],
  ['Additional Charges', '/billing/additional-charges', IndianRupee],
  ['Late Fees', '/billing/late-fees', HandCoins],
  ['Outstanding', '/billing/outstanding', WalletCards],
  ['Settings', '/billing/settings', Settings],
];

export function BillingNav() {
  return (
    <nav aria-label="Billing navigation" className="overflow-x-auto">
      <div className="flex min-w-max gap-1 rounded-xl border border-border bg-card p-1.5">
        {items.map(([label, to, Icon, end]) => (
          <NavLink
            className={({ isActive }) => cn(
              'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium',
              isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
            end={end}
            key={to}
            to={to}
          >
            <Icon className="size-4" />{label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
