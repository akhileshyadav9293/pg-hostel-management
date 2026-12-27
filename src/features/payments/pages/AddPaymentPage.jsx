import { PageHeader } from '@/components/common/PageHeader';
import { PaymentForm } from '../components/PaymentForm';
import { PaymentsNav } from '../components/PaymentsNav';

export function AddPaymentPage() {
  return <div className="mx-auto max-w-5xl space-y-6"><PaymentsNav /><PageHeader description="Record a demo payment, allocate it to eligible invoices and generate one receipt." title="Record Payment" /><PaymentForm /></div>;
}
