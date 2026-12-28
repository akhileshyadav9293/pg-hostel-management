import { forwardRef } from 'react';

import { cn } from '@/utils/cn';

export const Input = forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input
    className={cn(
      'flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-xs transition-[border-color,box-shadow,background-color] placeholder:text-muted-foreground hover:border-slate-400/60 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 dark:hover:border-slate-500/60',
      className,
    )}
    ref={ref}
    type={type}
    {...props}
  />
));

Input.displayName = 'Input';
