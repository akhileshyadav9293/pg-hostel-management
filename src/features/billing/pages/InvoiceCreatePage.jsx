import { PageHeader } from '@/components/common/PageHeader';
import { BillingNav } from '../components/BillingNav';
import { InvoiceForm } from '../components/InvoiceForm';

export function InvoiceCreatePage() {
  return <div className="mx-auto max-w-5xl space-y-6"><BillingNav /><PageHeader description="Create a resident invoice with dynamic line items and totals." title="Create Invoice" /><InvoiceForm /></div>;
}
