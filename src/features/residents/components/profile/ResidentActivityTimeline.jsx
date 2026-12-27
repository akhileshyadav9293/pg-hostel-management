import { BedDouble, CircleCheck, FileText, Pencil, Power, StickyNote } from 'lucide-react';

import { EmptyState } from '@/components/common/EmptyState';
import { Card } from '@/components/ui/Card';

import { formatResidentDate } from '../../utils/residentHelpers';

const icons = { created: CircleCheck, updated: Pencil, status: Power, assigned: BedDouble, 'changed-bed': BedDouble, released: BedDouble, document: FileText, note: StickyNote };

export function ResidentActivityTimeline({ resident }) {
  const activities = [...resident.activities].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return <Card className="p-5 sm:p-6"><h2 className="font-semibold">Activity Timeline</h2>{activities.length ? <ol className="relative mt-6 space-y-6 before:absolute before:bottom-3 before:left-4 before:top-3 before:w-px before:bg-border">{activities.map((entry) => { const Icon = icons[entry.type] ?? CircleCheck; return <li className="relative flex gap-4" key={entry.id}><span className="z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-4 border-card bg-primary/15 text-primary"><Icon className="size-3.5" /></span><div><p className="text-sm font-medium">{entry.title}</p><p className="mt-0.5 text-sm text-muted-foreground">{entry.description}</p><p className="mt-1 text-[11px] text-muted-foreground">{entry.by} · {formatResidentDate(entry.at?.slice(0, 10))}</p></div></li>; })}</ol> : <EmptyState description="Profile actions will appear here." title="No activity" />}</Card>;
}
