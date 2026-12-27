import { BED_STATUSES } from '../utils/roomConstants';

const colors = {
  Available: 'bg-emerald-500',
  Occupied: 'bg-blue-500',
  Reserved: 'bg-amber-500',
  Maintenance: 'bg-red-500',
  Inactive: 'bg-slate-400',
};

export function BedStatusLegend() {
  return (
    <ul aria-label="Bed status legend" className="flex flex-wrap gap-x-4 gap-y-2">
      {BED_STATUSES.map((status) => (
        <li className="inline-flex items-center gap-2 text-xs text-muted-foreground" key={status}>
          <span className={`size-2.5 rounded-full ${colors[status]}`} />
          {status}
        </li>
      ))}
    </ul>
  );
}
