import { PageHeader } from '@/components/common/PageHeader';
import { DepositForm } from '../components/DepositForm';
import { PaymentsNav } from '../components/PaymentsNav';

export function AddSecurityDepositPage() {
  return <div className="mx-auto max-w-5xl space-y-6"><PaymentsNav /><PageHeader description="Collect a refundable deposit using the central payment and receipt workflow." title="Collect Security Deposit" /><DepositForm /></div>;
}
