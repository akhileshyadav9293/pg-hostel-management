import { ArrowLeft } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';

import { PropertyForm } from '../components/PropertyForm';
import { usePropertyStore } from '../store/propertyStore';

export function EditPropertyPage() {
  const { propertyId } = useParams();
  const property = usePropertyStore((state) => state.getPropertyById(propertyId));
  if (!property) return <Navigate replace to="/404" />;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        actions={
          <Button asChild variant="secondary">
            <Link to={`/properties/${property.id}`}><ArrowLeft /> Back to Details</Link>
          </Button>
        }
        description={`Editing ${property.code}. Existing inventory and residents are preserved.`}
        title={`Edit ${property.name}`}
      />
      <PropertyForm generatedCode={property.code} initialProperty={property} key={property.updatedAt} />
    </div>
  );
}
