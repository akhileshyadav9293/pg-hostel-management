import { useId } from 'react';

import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

export function WidgetHeader({ id, title, description, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 p-5">
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight" id={id}>
          {title}
        </h2>
        {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function WidgetCard({ title, description, action, className, children }) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className={cn('min-w-0', className)}>
      <Card className="ui-card-hover flex h-full flex-col">
        <WidgetHeader action={action} description={description} id={titleId} title={title} />
        <div className="flex-1 px-5 pb-5">{children}</div>
      </Card>
    </section>
  );
}
