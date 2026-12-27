import { formatDistance } from 'date-fns';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('en-IN');

export function formatCurrency(value) {
  return currencyFormatter.format(value);
}

/** Short Indian notation for chart axes: ₹8.5K, ₹2.4L, ₹1.2Cr. */
export function formatCompactCurrency(value) {
  const units = [
    [1e7, 'Cr'],
    [1e5, 'L'],
    [1e3, 'K'],
  ];
  const unit = units.find(([size]) => Math.abs(value) >= size);
  const sign = value < 0 ? '-' : '';

  if (!unit) return `${sign}₹${Math.abs(value)}`;
  return `${sign}₹${Number((Math.abs(value) / unit[0]).toFixed(1))}${unit[1]}`;
}

export function formatNumber(value) {
  return numberFormatter.format(value);
}

export function formatPercent(value) {
  return `${Number(value.toFixed(1))}%`;
}

export function formatRelative(timestamp, now) {
  return formatDistance(timestamp, now, { addSuffix: true });
}
