import { Navigate, useParams } from 'react-router-dom';

import { PageHeader } from '@/components/common/PageHeader';

import { ResidentForm } from '../components/ResidentForm';
import { useResidentStore } from '../store/residentStore';

export function EditResidentPage() {
  const { residentId } = useParams();
  const resident = useResidentStore((state) => state.getResidentById(residentId));
  if (!resident) return <Navigate replace to="/404" />;
  return <div className="mx-auto max-w-5xl space-y-6"><PageHeader description={`Editing ${resident.residentId}. Bed moves are managed from the profile page.`} title={`Edit ${resident.fullName}`} /><ResidentForm resident={resident} /></div>;
}
