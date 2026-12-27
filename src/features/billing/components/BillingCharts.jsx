import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

const colors = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#94a3b8'];
const currencyTick = (value) => `₹${Math.round(value / 1000)}k`;

export function BillingCharts({ invoices, properties }) {
  const monthly = useMemo(() => Object.values(invoices.reduce((result, invoice) => {
    if (['Draft', 'Cancelled', 'Voided'].includes(invoice.status)) return result;
    const month = invoice.periodStart.slice(0, 7);
    result[month] ??= { month, billed: 0, collected: 0, outstanding: 0 };
    result[month].billed += invoice.totalAmount;
    result[month].collected += invoice.paidAmount;
    result[month].outstanding += invoice.balance;
    return result;
  }, {})).sort((a, b) => a.month.localeCompare(b.month)).slice(-6), [invoices]);
  const propertyRows = properties.map((property) => {
    const rows = invoices.filter((item) => item.propertyId === property.id && !['Draft', 'Cancelled', 'Voided'].includes(item.status));
    return { name: property.code, property: property.name, billed: rows.reduce((sum, item) => sum + item.totalAmount, 0), collected: rows.reduce((sum, item) => sum + item.paidAmount, 0) };
  });
  const statuses = Object.entries(invoices.reduce((result, invoice) => ({ ...result, [invoice.status]: (result[invoice.status] || 0) + 1 }), {})).map(([name, value]) => ({ name, value }));
  return <div className="grid gap-5 xl:grid-cols-2"><ChartCard title="Monthly Billing vs Collection"><ResponsiveContainer height={280} width="100%"><BarChart data={monthly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis tickFormatter={currencyTick} /><Tooltip formatter={(value) => formatCurrency(value)} /><Legend /><Bar dataKey="billed" fill="#6366f1" name="Billed" radius={[4, 4, 0, 0]} /><Bar dataKey="collected" fill="#22c55e" name="Collected" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard><ChartCard title="Property-wise Rent Collection"><ResponsiveContainer height={280} width="100%"><BarChart data={propertyRows}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis tickFormatter={currencyTick} /><Tooltip formatter={(value) => formatCurrency(value)} labelFormatter={(_, payload) => payload[0]?.payload?.property} /><Legend /><Bar dataKey="billed" fill="#a5b4fc" name="Billed" radius={[4, 4, 0, 0]} /><Bar dataKey="collected" fill="#6366f1" name="Collected" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard><ChartCard title="Invoice Status Distribution"><ResponsiveContainer height={280} width="100%"><PieChart><Pie data={statuses} dataKey="value" innerRadius={65} nameKey="name" outerRadius={100} paddingAngle={2}>{statuses.map((item, index) => <Cell fill={colors[index % colors.length]} key={item.name} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></ChartCard><ChartCard title="Monthly Outstanding Trend"><ResponsiveContainer height={280} width="100%"><LineChart data={monthly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis tickFormatter={currencyTick} /><Tooltip formatter={(value) => formatCurrency(value)} /><Line dataKey="outstanding" dot={{ r: 3 }} name="Outstanding" stroke="#ef4444" strokeWidth={3} type="monotone" /></LineChart></ResponsiveContainer></ChartCard></div>;
}

function ChartCard({ title, children }) {
  return <Card className="p-5"><h2 className="mb-5 font-semibold">{title}</h2>{children}</Card>;
}
