import { Construction, Plus } from 'lucide-react';

import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function PlaceholderPage({
  title,
  description = `${title} module foundation is ready. Connect its demo data and workflows in the next development step.`,
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <Button disabled size="sm">
            <Plus />
            Add new
          </Button>
        }
        description={description}
        title={title}
      />
      <Card>
        <EmptyState
          description="This placeholder confirms that routing and the shared application layout are working."
          icon={Construction}
          title={`${title} is ready`}
        />
      </Card>
    </div>
  );
}
