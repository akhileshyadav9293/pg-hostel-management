import { Search } from 'lucide-react';
import { useId } from 'react';

import { Input } from '@/components/ui/Input';
import { cn } from '@/utils/cn';

export function SearchInput({ className, placeholder = 'Search...', ...props }) {
  const id = useId();

  return (
    <div className={cn('group relative', className)}>
      <label className="sr-only" htmlFor={id}>
        Search
      </label>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
      <Input className="pl-9" id={id} placeholder={placeholder} type="search" {...props} />
    </div>
  );
}
