import { Download, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { DateRangePicker } from '@/components/common/DateRangePicker';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { demoPropertyOptions } from '@/data/mock/demoData';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/date';

import { DATE_PRESETS } from '../constants/dashboardConstants';
import { useDashboardStore } from '../store/useDashboardStore';
import { downloadReport } from '../utils/exportReport';

export function DashboardHeader({ view }) {
  const datePreset = useDashboardStore((state) => state.datePreset);
  const customFrom = useDashboardStore((state) => state.customFrom);
  const customTo = useDashboardStore((state) => state.customTo);
  const propertyId = useDashboardStore((state) => state.propertyId);
  const isRefreshing = useDashboardStore((state) => state.isRefreshing);
  const historyStart = useDashboardStore((state) => state.dataset.historyStart);
  const today = useDashboardStore((state) => state.dataset.referenceDate);
  const setDatePreset = useDashboardStore((state) => state.setDatePreset);
  const setCustomRange = useDashboardStore((state) => state.setCustomRange);
  const setPropertyId = useDashboardStore((state) => state.setPropertyId);
  const refresh = useDashboardStore((state) => state.refresh);

  const handleRefresh = async () => {
    try {
      if (await refresh()) toast.success('Dashboard refreshed');
    } catch (error) {
      console.error(error);
      toast.error('The dashboard could not be refreshed. Please try again.');
    }
  };

  const handleExport = async () => {
    try {
      const { fileName, result } = await downloadReport(view);
      if (result !== 'cancelled') {
        toast.success(result === 'shared' ? 'Report shared' : 'Report exported', {
          description: fileName,
        });
      }
    } catch (error) {
      console.error(error);
      toast.error('The report could not be exported.');
    }
  };

  return (
    <header className="space-y-4">
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <li>
            <Link className="rounded hover:text-primary" to="/">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            Dashboard
          </li>
        </ol>
      </nav>

      <PageHeader
        actions={
          <>
            <Button disabled={isRefreshing} onClick={handleRefresh} size="sm" variant="secondary">
              <RefreshCw aria-hidden="true" className={cn(isRefreshing && 'animate-spin')} />
              Refresh
            </Button>
            <Button onClick={handleExport} size="sm">
              <Download aria-hidden="true" />
              Export report
            </Button>
          </>
        }
        description="Overview of your PG & Hostel operations."
        title="Dashboard"
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
        <div className="grid grid-cols-1 gap-3 sm:flex">
          <FilterDropdown
            label="Date range"
            onChange={(event) => setDatePreset(event.target.value)}
            options={DATE_PRESETS}
            value={datePreset}
          />
          <FilterDropdown
            label="Property"
            onChange={(event) => setPropertyId(event.target.value)}
            options={demoPropertyOptions}
            value={propertyId}
          />
        </div>
        {datePreset === 'custom' ? (
          <DateRangePicker
            from={customFrom}
            max={today}
            min={historyStart}
            onFromChange={(value) => setCustomRange({ customFrom: value })}
            onToChange={(value) => setCustomRange({ customTo: value })}
            to={customTo}
          />
        ) : null}
        <p aria-live="polite" className="text-xs text-muted-foreground lg:ml-auto">
          <span className="font-medium text-foreground">{view.range.label}</span>
          {' · '}Updated {formatDate(new Date(view.generatedAt), 'h:mm:ss a')}
        </p>
      </div>
    </header>
  );
}
