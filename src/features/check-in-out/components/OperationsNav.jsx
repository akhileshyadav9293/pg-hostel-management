import { ClipboardCheck, LayoutDashboard, LogIn, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';

const links = [
  ['Dashboard', '/check-in-out', LayoutDashboard],
  ['Check-ins', '/check-in-out/check-ins', LogIn],
  ['Check-outs', '/check-in-out/check-outs', LogOut],
  ['Inspections', '/check-in-out/inspections', ClipboardCheck],
];

export function OperationsNav() {
  return <nav aria-label="Check-in and check-out navigation" className="flex gap-1 overflow-x-auto border-b border-border">{links.map(([label, to, Icon]) => <Link className="flex shrink-0 items-center gap-2 rounded-t-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground" key={to} to={to}><Icon className="size-4" />{label}</Link>)}</nav>;
}
