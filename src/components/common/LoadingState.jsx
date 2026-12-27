import { Skeleton } from '@/components/ui/Skeleton';

export function LoadingState({ rows = 4, columns = 4 }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div className="flex items-center gap-4" key={rowIndex}>
          {Array.from({ length: columns }).map((__, columnIndex) => (
            <Skeleton className="h-10 flex-1" key={columnIndex} />
          ))}
        </div>
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}
