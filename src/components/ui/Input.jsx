import { forwardRef } from 'react';

import { cn } from '@/utils/cn';

export const Input = forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input
    className={cn(
      'flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60',
      className,
    )}
    ref={ref}
    type={type}
    {...props}
  />
));

Input.displayName = 'Input';
