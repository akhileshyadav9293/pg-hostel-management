import { ChevronRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';

const links = [
  ['Overview', '/rooms-beds'],
  ['Buildings', '/rooms-beds/buildings'],
  ['Floors', '/rooms-beds/floors'],
  ['Rooms', '/rooms-beds/rooms'],
  ['Beds', '/rooms-beds/beds'],
];

export function RoomsBedsHeader({ title, description, addLabel, addTo }) {
  return (
    <header className="space-y-5">
      <nav aria-label="Rooms and beds navigation">
        <div className="flex gap-1 overflow-x-auto border-b border-border">
          {links.map(([label, to]) => (
            <Link
              className="shrink-0 rounded-t-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              key={to}
              to={to}
            >
              {label}
            </Link>
          ))}
        </div>
      </nav>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link to="/">Home</Link><ChevronRight className="size-3" />
        <Link to="/rooms-beds">Rooms & Beds</Link><ChevronRight className="size-3" />
        <span className="text-foreground">{title}</span>
      </div>
      <PageHeader
        actions={
          addTo && (
            <Button asChild><Link to={addTo}><Plus /> {addLabel ?? 'Add new'}</Link></Button>
          )
        }
        description={description}
        title={title}
      />
    </header>
  );
}
