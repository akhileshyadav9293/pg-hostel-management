import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { Card } from '@/components/ui/Card';
import { formatCompactCurrency, formatNumber } from '@/features/dashboard/utils/formatters';

const colors = { Pending: '#f59e0b', Reserved: '#8b5cf6', Confirmed: '#6366f1', 'Checked In': '#0ea5e9', Cancelled: '#ef4444', Expired: '#94a3b8', Enquiry: '#14b8a6', Waitlisted: '#64748b' };

export function BookingDistribution({ bookings }) {
  const counts = Object.entries(bookings.reduce((result, booking) => ({ ...result, [booking.status]: (result[booking.status] ?? 0) + 1 }), {})).map(([name, value]) => ({ name, value, fill: colors[name] ?? '#64748b' }));
  return <Card className="p-5"><h2 className="font-semibold">Booking Status Distribution</h2><div aria-label="Booking status chart" className="mt-4 h-72"><ResponsiveContainer initialDimension={{ width: 280, height: 288 }}><PieChart><Pie data={counts} dataKey="value" innerRadius={65} isAnimationActive={false} outerRadius={95} /><Tooltip /></PieChart></ResponsiveContainer></div></Card>;
}

export function BookingTrends({ bookings }) {
  const now = new Date();
  const data = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const month = date.toLocaleDateString('en-IN', { month: 'short' });
    const key = date.toISOString().slice(0, 7);
    const rows = bookings.filter((booking) => booking.bookingDate.startsWith(key));
    return { month, bookings: rows.length, amount: rows.reduce((sum, booking) => sum + Number(booking.bookingAmount || 0), 0) };
  });
  return <Card className="p-5"><h2 className="font-semibold">Monthly Booking Trends</h2><div aria-label="Monthly booking trend chart" className="mt-4 h-72"><ResponsiveContainer initialDimension={{ width: 500, height: 288 }}><BarChart data={data}><CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} /><XAxis axisLine={false} dataKey="month" tickLine={false} /><YAxis axisLine={false} tickFormatter={formatNumber} tickLine={false} /><Tooltip formatter={(value, name) => name === 'Booking amount' ? formatCompactCurrency(value) : formatNumber(value)} /><Legend /><Bar dataKey="bookings" fill="hsl(var(--primary))" isAnimationActive={false} name="Bookings" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>;
}
