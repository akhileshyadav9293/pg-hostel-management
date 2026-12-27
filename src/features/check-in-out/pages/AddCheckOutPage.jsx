import { PageHeader } from '@/components/common/PageHeader';

import { CheckOutForm } from '../components/CheckOutForm';
import { OperationsNav } from '../components/OperationsNav';

export function AddCheckOutPage() {
  return <div className="mx-auto max-w-5xl space-y-6"><OperationsNav /><PageHeader description="Inspect, reconcile handovers and explicitly finalize resident departure." title="New Check-out" /><CheckOutForm /></div>;
}
