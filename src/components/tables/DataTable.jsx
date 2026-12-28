import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { Pagination } from '@/components/common/Pagination';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

export function DataTable({
  columns,
  data,
  getRowId,
  isLoading = false,
  emptyState,
  pagination,
  toolbar,
  caption,
  compact = false,
  className,
}) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      {toolbar ? <div className="border-b border-border">{toolbar}</div> : null}
      <div
        aria-label={`${caption || 'Data'} table. Swipe horizontally to view all columns.`}
        className="ui-table-scroll overflow-x-auto"
        tabIndex={0}
      >
        <table
          className={cn(
            'w-full border-collapse text-left text-sm',
            compact ? 'min-w-[520px]' : 'min-w-[640px]',
          )}
        >
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead className="bg-muted/70">
            <tr>
              {columns.map((column) => (
                <th
                  className={cn(
                    'whitespace-nowrap font-semibold uppercase tracking-wide text-muted-foreground',
                    compact ? 'px-4 py-2.5 text-[11px]' : 'px-5 py-3 text-[11px]',
                  )}
                  key={column.key}
                  scope="col"
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody
            className="divide-y divide-border"
            key={`${pagination?.page ?? 1}:${data.map((row, index) => getRowId(row, index)).join('|')}`}
          >
            {data.map((row, index) => (
              <tr
                className="ui-table-row transition-colors duration-150 hover:bg-primary/[0.035]"
                key={getRowId(row, index)}
                style={{ '--row-index': Math.min(index, 8) }}
              >
                {columns.map((column) => (
                  <td
                    className={compact ? 'whitespace-nowrap px-4 py-3' : 'px-5 py-4'}
                    key={column.key}
                  >
                    {column.render ? column.render(row[column.key], row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {isLoading ? (
        <div className="border-t border-border p-5">
          <LoadingState columns={columns.length} />
        </div>
      ) : data.length === 0 ? (
        <div className="border-t border-border">
          <EmptyState {...emptyState} />
        </div>
      ) : null}
      {pagination ? <Pagination {...pagination} /> : null}
    </Card>
  );
}
