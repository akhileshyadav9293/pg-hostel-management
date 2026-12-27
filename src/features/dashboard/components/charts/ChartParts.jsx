import { ResponsiveContainer } from 'recharts';

export function ChartFrame({ label, children }) {
  return (
    <div aria-label={label} className="h-72 w-full min-w-0" role="group">
      <ResponsiveContainer height="100%" initialDimension={{ width: 320, height: 288 }} width="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

export function ChartTooltip({ active, payload, label, formatValue }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-lg">
      {label ? <p className="mb-1 font-semibold">{label}</p> : null}
      <ul className="space-y-1">
        {payload.map((entry) => (
          <li className="flex items-center gap-2" key={entry.name}>
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{ background: entry.color ?? entry.payload?.fill }}
            />
            <span className="text-muted-foreground">{entry.name}</span>
            <span className="ml-auto pl-3 font-medium">{formatValue(entry.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function renderLegendText(value) {
  return <span className="text-xs text-muted-foreground">{value}</span>;
}
