import { forwardRef } from 'react';

import { cn } from '@/utils/cn';

export const Select = forwardRef(({ className, children, ...props }, ref) => (
  <select
    className={cn(
      'flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-xs transition-[border-color,box-shadow,background-color] hover:border-slate-400/60 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-muted dark:hover:border-slate-500/60',
      className,
    )}
    ref={ref}
    {...props}
  >
    {children}
  </select>
));

Select.displayName = 'Select';
