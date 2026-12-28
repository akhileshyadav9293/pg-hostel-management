import { EmptyState } from '@/components/common/EmptyState';
import { cn } from '@/utils/cn';

import { WidgetCard } from '../WidgetCard';

/** A titled list of icon + text rows, shared by the activity widgets. */
export function FeedWidget({ title, description, action, items, emptyTitle, emptyDescription, sortItems = false }) {
  const orderedItems = sortItems
    ? [...items].sort((a, b) => String(b.timestamp ?? '').localeCompare(String(a.timestamp ?? '')))
    : items;

  return (
    <WidgetCard action={action} description={description} title={title}>
      {orderedItems.length ? (
        <ul className="ui-stagger space-y-1">
          {orderedItems.map(({ id, icon: Icon, iconClassName, title: itemTitle, detail, meta, aside }, index) => (
            <li
              className={cn(
                'group relative flex gap-3 rounded-xl border border-transparent px-2 py-3 transition-[background-color,border-color,translate] duration-200 hover:translate-x-0.5 hover:bg-muted/40',
                index === 0 && 'border-primary/15 bg-primary/[0.055] pr-3',
              )}
              key={id}
            >
              <span
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary',
                  iconClassName,
                )}
              >
                <Icon aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium">{itemTitle}</p>
                  {index === 0 ? (
                    <span className="inline-flex shrink-0 items-center rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary ring-1 ring-primary/15">
                      Latest
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground">{detail}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{meta}</p>
              </div>
              {aside ? <div className="shrink-0 self-start">{aside}</div> : null}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState description={emptyDescription} title={emptyTitle} />
      )}
    </WidgetCard>
  );
}
