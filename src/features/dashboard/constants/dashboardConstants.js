export const DATE_PRESETS = [
  { label: 'Today', value: 'today' },
  { label: 'Last 7 Days', value: 'last7' },
  { label: 'Last 30 Days', value: 'last30' },
  { label: 'This Month', value: 'thisMonth' },
  { label: 'Last Month', value: 'lastMonth' },
  { label: 'Custom Range', value: 'custom' },
];

export const DEFAULT_FILTERS = {
  datePreset: 'thisMonth',
  customFrom: '',
  customTo: '',
  propertyId: 'all',
};

export const FILTER_STORAGE_KEY = 'dashboard-filters';

export const HISTORY_MONTHS = 12;
export const CHART_MONTHS = 6;
export const UPCOMING_CHECKOUT_DAYS = 30;
export const AGREEMENT_EXPIRY_DAYS = 60;
export const AGREEMENT_TERM_MONTHS = 11;
export const TABLE_PAGE_SIZE = 6;
export const REFRESH_DELAY_MS = 600;

export const BOOKING_STATUSES = ['Confirmed', 'Pending', 'Cancelled'];
export const PAYMENT_METHODS = ['Cash', 'UPI', 'Bank Transfer'];
export const PENDING_RENT_STATUSES = ['Pending', 'Overdue'];

export const CHART_COLORS = {
  primary: 'hsl(var(--primary))',
  billed: '#0ea5e9',
  expense: '#f59e0b',
  reserved: '#f59e0b',
  available: 'hsl(var(--muted-foreground) / 0.3)',
  grid: 'hsl(var(--border))',
  axis: 'hsl(var(--muted-foreground))',
};

export const QUICK_ACTIONS = [
  { id: 'property', label: 'Add Property', path: '/properties/add' },
  { id: 'resident', label: 'Add Resident', path: '/residents' },
  { id: 'booking', label: 'Add Booking', path: '/bookings' },
  { id: 'payment', label: 'Record Payment', path: '/payments' },
  { id: 'expense', label: 'Add Expense', path: '/expenses' },
];
