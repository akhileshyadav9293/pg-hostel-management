import { EmptyState } from '@/components/common/EmptyState';
import { cn } from '@/utils/cn';

import { WidgetCard } from '../WidgetCard';

/** A titled list of icon + text rows, shared by the activity widgets. */
export function FeedWidget({ title, description, action, items, emptyTitle, emptyDescription }) {
  return (
    <WidgetCard action={action} description={description} title={title}>
      {items.length ? (
        <ul className="divide-y divide-border">
          {items.map(({ id, icon: Icon, iconClassName, title: itemTitle, detail, meta, aside }) => (
            <li className="flex gap-3 py-3 first:pt-0 last:pb-0" key={id}>
              <span
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary',
                  iconClassName,
                )}
              >
                <Icon aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{itemTitle}</p>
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
