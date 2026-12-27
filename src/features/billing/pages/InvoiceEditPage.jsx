import { Navigate, useParams } from 'react-router-dom';

import { PageHeader } from '@/components/common/PageHeader';
import { BillingNav } from '../components/BillingNav';
import { InvoiceForm } from '../components/InvoiceForm';
import { useBillingStore } from '../store/billingStore';

export function InvoiceEditPage() {
  const { invoiceId } = useParams();
  const invoice = useBillingStore((state) => state.getInvoiceById(invoiceId));
  if (!invoice) return <Navigate replace to="/404" />;
  if (invoice.status !== 'Draft') return <Navigate replace to={`/billing/invoices/${invoice.id}`} />;
  return <div className="mx-auto max-w-5xl space-y-6"><BillingNav /><PageHeader description={`Edit ${invoice.invoiceNumber}. Issued invoices are immutable.`} title="Edit Invoice" /><InvoiceForm invoice={invoice} /></div>;
}
