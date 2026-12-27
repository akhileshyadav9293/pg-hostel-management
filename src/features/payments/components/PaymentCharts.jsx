import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/features/dashboard/utils/formatters';

const palette = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#0ea5e9', '#a855f7'];
const activeRevenue = (payment) => payment.status === 'Completed' && payment.category !== 'Security Deposit';

export function PaymentCharts({ payments, refunds, properties }) {
  const monthly = useMemo(() => Object.values(payments.reduce((result, payment) => {
    const month = payment.paymentDate.slice(0, 7);
    result[month] ??= { month, collections: 0, refunds: 0 };
    if (activeRevenue(payment)) result[month].collections += payment.amount;
    return result;
  }, {})).map((row) => ({ ...row, refunds: refunds.filter((refund) => refund.status === 'Completed' && refund.completionDate?.startsWith(row.month)).reduce((sum, refund) => sum + refund.amount, 0) })).sort((a, b) => a.month.localeCompare(b.month)).slice(-6), [payments, refunds]);
  const methods = distribution(payments.filter((item) => item.status === 'Completed'), 'paymentMethod');
  const categories = distribution(payments.filter((item) => item.status === 'Completed' && item.category !== 'Security Deposit'), 'category');
  const propertyRows = properties.map((property) => ({ code: property.code, name: property.name, amount: payments.filter((item) => item.propertyId === property.id && activeRevenue(item)).reduce((sum, item) => sum + item.amount, 0) }));
  const money = (value) => formatCurrency(value);
  return <div className="grid gap-5 xl:grid-cols-2"><ChartCard title="Monthly Collection Overview"><ResponsiveContainer height={280} width="100%"><LineChart data={monthly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis tickFormatter={(value) => `₹${Math.round(value / 1000)}k`} /><Tooltip formatter={money} /><Legend /><Line dataKey="collections" name="Collections" stroke="#6366f1" strokeWidth={3} type="monotone" /></LineChart></ResponsiveContainer></ChartCard><ChartCard title="Payment Method Distribution"><Donut rows={methods} /></ChartCard><ChartCard title="Payment Category Distribution"><Donut rows={categories} /></ChartCard><ChartCard title="Monthly Refund Overview"><ResponsiveContainer height={280} width="100%"><BarChart data={monthly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis tickFormatter={(value) => `₹${Math.round(value / 1000)}k`} /><Tooltip formatter={money} /><Bar dataKey="refunds" fill="#f59e0b" name="Refunds" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard><ChartCard title="Property-wise Collection"><ResponsiveContainer height={280} width="100%"><BarChart data={propertyRows}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="code" /><YAxis tickFormatter={(value) => `₹${Math.round(value / 1000)}k`} /><Tooltip formatter={money} labelFormatter={(_, payload) => payload[0]?.payload?.name} /><Bar dataKey="amount" fill="#6366f1" name="Collections" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></ChartCard></div>;
}

function distribution(rows, key) {
  return Object.entries(rows.reduce((result, item) => ({ ...result, [item[key]]: (result[item[key]] || 0) + item.amount }), {})).map(([name, value]) => ({ name, value }));
}

function ChartCard({ title, children }) {
  return <Card className="p-5"><h2 className="mb-5 font-semibold">{title}</h2>{children}</Card>;
}

function Donut({ rows }) {
  return <ResponsiveContainer height={280} width="100%"><PieChart><Pie data={rows} dataKey="value" innerRadius={65} nameKey="name" outerRadius={100} paddingAngle={2}>{rows.map((row, index) => <Cell fill={palette[index % palette.length]} key={row.name} />)}</Pie><Tooltip formatter={(value) => formatCurrency(value)} /><Legend /></PieChart></ResponsiveContainer>;
}
