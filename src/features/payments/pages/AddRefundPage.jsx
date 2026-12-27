import { PageHeader } from '@/components/common/PageHeader';
import { RefundForm } from '../components/RefundForm';
import { PaymentsNav } from '../components/PaymentsNav';

export function AddRefundPage() {
  return <div className="mx-auto max-w-5xl space-y-6"><PaymentsNav /><PageHeader description="Validate refundable balance and create an approval-controlled refund request." title="Create Refund" /><RefundForm /></div>;
}
