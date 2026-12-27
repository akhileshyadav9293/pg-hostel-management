import { PageHeader } from '@/components/common/PageHeader';

import { CheckInForm } from '../components/CheckInForm';
import { OperationsNav } from '../components/OperationsNav';

export function AddCheckInPage() {
  return <div className="mx-auto max-w-5xl space-y-6"><OperationsNav /><PageHeader description="Verify, hand over, record access and complete resident arrival." title="New Check-in" /><CheckInForm /></div>;
}
