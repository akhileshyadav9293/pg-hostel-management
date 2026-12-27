import { Navigate, useParams } from 'react-router-dom';

import { BedForm } from '../components/BedForm';
import { RoomsBedsHeader } from '../components/RoomsBedsHeader';
import { useRoomManagementStore } from '../store/roomManagementStore';

export function BedFormPage() {
  const { bedId } = useParams();
  const bed = useRoomManagementStore((state) => bedId ? state.beds.find((item) => item.id === bedId) : null);
  if (bedId && !bed) return <Navigate replace to="/404" />;
  return <div className="mx-auto max-w-5xl space-y-6"><RoomsBedsHeader description="Bed hierarchy, pricing and operational status." title={bed ? `Edit Bed ${bed.number}` : 'Add Bed'} /><BedForm bed={bed} /></div>;
}
