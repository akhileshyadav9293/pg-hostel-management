import { Card } from '@/components/ui/Card';

export function FormSection({ number, title, description, children }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex gap-3 border-b border-border bg-muted/25 px-5 py-4 sm:px-6">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
          {number}
        </span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
      </div>
      <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">{children}</div>
    </Card>
  );
}
