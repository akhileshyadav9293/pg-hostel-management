import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';

import { PropertyForm } from '../components/PropertyForm';
import { nextPropertyCode } from '../services/propertyService';
import { usePropertyStore } from '../store/propertyStore';

export function AddPropertyPage() {
  const properties = usePropertyStore((state) => state.properties);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        actions={
          <Button asChild variant="secondary">
            <Link to="/properties"><ArrowLeft /> Back to Properties</Link>
          </Button>
        }
        description="Add a complete property profile. All data is stored in this browser."
        title="Add Property"
      />
      <PropertyForm generatedCode={nextPropertyCode(properties)} />
    </div>
  );
}
