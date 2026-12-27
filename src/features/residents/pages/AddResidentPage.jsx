import { PageHeader } from '@/components/common/PageHeader';

import { ResidentForm } from '../components/ResidentForm';

export function AddResidentPage() {
  return <div className="mx-auto max-w-5xl space-y-6"><PageHeader description="Add a resident profile and optionally allocate an eligible bed." title="Add Resident" /><ResidentForm /></div>;
}
