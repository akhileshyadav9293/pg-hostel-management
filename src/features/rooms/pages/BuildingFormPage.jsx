import { Navigate, useParams } from 'react-router-dom';

import { BuildingForm } from '../components/BuildingForm';
import { RoomsBedsHeader } from '../components/RoomsBedsHeader';
import { useRoomManagementStore } from '../store/roomManagementStore';

export function BuildingFormPage() {
  const { buildingId } = useParams();
  const building = useRoomManagementStore((state) => buildingId ? state.buildings.find((item) => item.id === buildingId) : null);
  if (buildingId && !building) return <Navigate replace to="/404" />;
  return <div className="mx-auto max-w-5xl space-y-6"><RoomsBedsHeader description="Configure a property building and management contact." title={building ? `Edit ${building.name}` : 'Add Building'} /><BuildingForm building={building} /></div>;
}
