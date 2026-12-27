import { useId } from 'react';

import { FilterDropdown } from '@/components/common/FilterDropdown';
import { SearchInput } from '@/components/common/SearchInput';
import { DataTable } from '@/components/tables/DataTable';

import { TABLE_PAGE_SIZE } from '../../constants/dashboardConstants';
import { useTableControls } from '../../hooks/useTableControls';
import { WidgetHeader } from '../WidgetCard';

/** Searchable, filterable and paginated table card. */
export function DashboardTable({
  title,
  description,
  action,
  rows,
  columns,
  searchKeys,
  searchPlaceholder,
  filter,
  emptyState,
}) {
  const titleId = useId();
  const controls = useTableControls({
    rows,
    searchKeys,
    filterKey: filter.key,
    pageSize: TABLE_PAGE_SIZE,
  });
  const isNarrowed = controls.search.trim() !== '' || controls.filter !== 'all';

  return (
    <section aria-labelledby={titleId} className="min-w-0">
      <DataTable
        caption={title}
        columns={columns}
        compact
        data={controls.pageRows}
        emptyState={
          isNarrowed
            ? { title: 'No matching records', description: 'Try a different search term or filter.' }
            : emptyState
        }
        getRowId={(row) => row.id}
        pagination={controls.pagination}
        toolbar={
          <>
            <WidgetHeader action={action} description={description} id={titleId} title={title} />
            <div className="flex flex-col gap-3 px-5 pb-4 sm:flex-row">
              <SearchInput
                className="sm:max-w-xs sm:flex-1"
                onChange={(event) => controls.setSearch(event.target.value)}
                placeholder={searchPlaceholder}
                value={controls.search}
              />
              <FilterDropdown
                label={filter.label}
                onChange={(event) => controls.setFilter(event.target.value)}
                options={[
                  { label: filter.allLabel, value: 'all' },
                  ...filter.options,
                ]}
                value={controls.filter}
              />
            </div>
          </>
        }
      />
    </section>
  );
}
