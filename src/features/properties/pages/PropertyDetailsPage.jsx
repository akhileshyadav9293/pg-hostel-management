import { Navigate, useNavigate, useParams } from 'react-router-dom';

import { PropertyDetailsHeader } from '../components/PropertyDetailsHeader';
import { PropertyDetailTabs } from '../components/PropertyDetailTabs';
import { PropertyGallery } from '../components/PropertyGallery';
import { usePropertyStore } from '../store/propertyStore';

export function PropertyDetailsPage() {
  const { propertyId } = useParams();
  const navigate = useNavigate();
  const property = usePropertyStore((state) => state.getPropertyById(propertyId));
  if (!property) return <Navigate replace to="/404" />;

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <PropertyDetailsHeader onDeleted={() => navigate('/properties')} property={property} />
      <PropertyGallery property={property} />
      <PropertyDetailTabs property={property} />
    </div>
  );
}
