import {
  Activity,
  BedDouble,
  Building2,
  FileText,
  Info,
  LayoutList,
  Sparkles,
  WalletCards,
} from 'lucide-react';
import { useState } from 'react';

import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

import { ActivityTab } from './details/ActivityTab';
import { DocumentsTab } from './details/DocumentsTab';
import { FacilitiesTab } from './details/FacilitiesTab';
import { FinancialTab } from './details/FinancialTab';
import { BuildingsTab, ResidentsTab, RoomsBedsTab } from './details/InventoryTabs';
import { OverviewTab } from './details/OverviewTab';

const tabs = [
  ['overview', 'Overview', Info, OverviewTab],
  ['buildings', 'Buildings', Building2, BuildingsTab],
  ['rooms', 'Rooms & Beds', BedDouble, RoomsBedsTab],
  ['residents', 'Residents', LayoutList, ResidentsTab],
  ['financial', 'Financial Summary', WalletCards, FinancialTab],
  ['facilities', 'Facilities', Sparkles, FacilitiesTab],
  ['documents', 'Documents', FileText, DocumentsTab],
  ['activity', 'Activity History', Activity, ActivityTab],
];

export function PropertyDetailTabs({ property }) {
  const [active, setActive] = useState('overview');
  const ActiveContent = tabs.find(([id]) => id === active)?.[3] ?? OverviewTab;

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <div aria-label="Property details" className="flex overflow-x-auto px-2" role="tablist">
          {tabs.map(([id, label, Icon]) => (
            <button
              aria-controls={`property-panel-${id}`}
              aria-selected={active === id}
              className={cn(
                'flex shrink-0 items-center gap-2 border-b-2 px-4 py-4 text-sm font-medium transition-colors',
                active === id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
              id={`property-tab-${id}`}
              key={id}
              onClick={() => setActive(id)}
              role="tab"
              type="button"
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
      </Card>
      <section
        aria-labelledby={`property-tab-${active}`}
        id={`property-panel-${active}`}
        role="tabpanel"
      >
        <ActiveContent property={property} />
      </section>
    </div>
  );
}
