import { Banknote, Building2, CalendarPlus, ReceiptIndianRupee, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/Button';

import { QUICK_ACTIONS } from '../../constants/dashboardConstants';
import { WidgetCard } from '../WidgetCard';

const icons = {
  property: Building2,
  resident: UserPlus,
  booking: CalendarPlus,
  payment: ReceiptIndianRupee,
  expense: Banknote,
};

export function QuickActions() {
  return (
    <WidgetCard title="Quick Actions">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {QUICK_ACTIONS.map((action) => {
          const Icon = icons[action.id];

          return (
            <Button
              asChild
              className="justify-start [&_svg]:transition-transform [&_svg]:duration-150 hover:[&_svg]:translate-x-0.5"
              key={action.id}
              variant="secondary"
            >
              <Link to={action.path}>
                <Icon aria-hidden="true" className="text-primary" />
                {action.label}
              </Link>
            </Button>
          );
        })}
      </div>
    </WidgetCard>
  );
}
