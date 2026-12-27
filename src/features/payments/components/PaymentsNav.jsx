import { BarChart3, FileText, LayoutDashboard, ReceiptIndianRupee, RefreshCcw, Settings, ShieldCheck } from 'lucide-react';
import { NavLink } from 'react-router-dom';

import { cn } from '@/utils/cn';

const items = [
  ['Overview', '/payments', LayoutDashboard, true],
  ['Transactions', '/payments/transactions', ReceiptIndianRupee],
  ['Receipts', '/payments/receipts', FileText],
  ['Security Deposits', '/payments/security-deposits', ShieldCheck],
  ['Refunds', '/payments/refunds', RefreshCcw],
  ['Reports', '/payments/reports', BarChart3],
  ['Settings', '/payments/settings', Settings],
];

export function PaymentsNav() {
  return <nav aria-label="Payment navigation" className="overflow-x-auto"><div className="flex min-w-max gap-1 rounded-xl border border-border bg-card p-1.5">{items.map(([label, to, Icon, end]) => <NavLink className={({ isActive }) => cn('flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium', isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground')} end={end} key={to} to={to}><Icon className="size-4" />{label}</NavLink>)}</div></nav>;
}
