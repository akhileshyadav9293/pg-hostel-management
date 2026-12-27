import { Printer } from 'lucide-react';
import { Navigate, useParams } from 'react-router-dom';

import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';

import { PaymentReceipt } from '../components/PaymentReceipt';
import { PaymentsNav } from '../components/PaymentsNav';
import { usePaymentDomain } from '../hooks/usePaymentDomain';

export function ReceiptDetailsPage() {
  const { receiptId } = useParams();
  const domain = usePaymentDomain();
  const receipt = domain.getReceiptById(receiptId);
  if (!receipt) return <Navigate replace to="/404" />;
  const payment = domain.getPaymentById(receipt.paymentId);
  const resident = domain.residentMap[receipt.residentId];
  const property = domain.propertyMap[receipt.propertyId];
  return <div className="mx-auto max-w-5xl space-y-6"><PaymentsNav /><PageHeader actions={<Button onClick={() => window.print()} variant="secondary"><Printer />Print / PDF</Button>} description="Reprinting preserves the original receipt number and never creates another payment." title={receipt.receiptNumber} /><PaymentReceipt bed={domain.roomDomain.beds.find((item) => item.id === payment.bedId)} payment={payment} property={property} receipt={receipt} resident={resident} room={domain.roomDomain.roomMap[payment.roomId]} settings={domain.settings} /></div>;
}
