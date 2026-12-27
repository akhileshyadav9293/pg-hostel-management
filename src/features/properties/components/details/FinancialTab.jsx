import { Banknote, IndianRupee, Landmark, ReceiptIndianRupee, ShieldCheck, Wallet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { StatCard } from '@/components/common/StatCard';
import { Card } from '@/components/ui/Card';
import { formatCompactCurrency, formatCurrency } from '@/features/dashboard/utils/formatters';

const definitions = [
  ['monthlyRevenue', 'Monthly Revenue', IndianRupee],
  ['rentCollected', 'Rent Collected', ReceiptIndianRupee],
  ['pendingRent', 'Pending Rent', Banknote],
  ['securityDepositCollected', 'Security Deposit', ShieldCheck],
  ['expenses', 'Expenses', Wallet],
  ['netIncome', 'Net Income', Landmark],
];

export function FinancialTab({ property }) {
  const financials = property.financials ?? {};
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {definitions.map(([key, title, icon]) => (
          <StatCard icon={icon} key={key} title={title} value={formatCurrency(financials[key] ?? 0)} />
        ))}
      </div>
      <Card className="p-5">
        <h3 className="font-semibold">Income and Expenses</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">Last 6 months</p>
        <div aria-label="Property monthly income and expenses" className="mt-5 h-80" role="group">
          <ResponsiveContainer height="100%" initialDimension={{ width: 320, height: 320 }} width="100%">
            <BarChart data={financials.history ?? []}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
              <XAxis axisLine={false} dataKey="month" tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
              <YAxis axisLine={false} tickFormatter={formatCompactCurrency} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} width={55} />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Legend />
              <Bar dataKey="income" fill="hsl(var(--primary))" isAnimationActive={false} name="Income" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" fill="#f59e0b" isAnimationActive={false} name="Expenses" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
