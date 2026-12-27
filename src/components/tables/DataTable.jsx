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
      <div className="overflow-x-auto">
        <table
          className={cn(
            'w-full border-collapse text-left text-sm',
            compact ? 'min-w-[520px]' : 'min-w-[640px]',
          )}
        >
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead className="bg-muted/60">
            <tr>
              {columns.map((column) => (
                <th
                  className={cn(
                    'whitespace-nowrap font-medium text-muted-foreground',
                    compact ? 'px-4 py-2.5 text-xs' : 'px-5 py-3.5',
                  )}
                  key={column.key}
                  scope="col"
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((row, index) => (
              <tr className="transition-colors hover:bg-muted/40" key={getRowId(row, index)}>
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
