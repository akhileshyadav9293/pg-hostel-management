import { Navigate, useParams } from 'react-router-dom';

import { PageHeader } from '@/components/common/PageHeader';
import { PaymentForm } from '../components/PaymentForm';
import { PaymentsNav } from '../components/PaymentsNav';
import { usePaymentDomain } from '../hooks/usePaymentDomain';

export function EditPaymentPage() {
  const { paymentId } = useParams();
  const payment = usePaymentDomain().getPaymentById(paymentId);
  if (!payment) return <Navigate replace to="/404" />;
  if (payment.status !== 'Pending') return <Navigate replace to={`/payments/${payment.id}`} />;
  return <div className="mx-auto max-w-5xl space-y-6"><PaymentsNav /><PageHeader description={`Edit pending payment ${payment.id}. Completed transactions require reversal records.`} title="Edit Payment" /><PaymentForm payment={payment} /></div>;
}
