import { forwardRef, useId } from 'react';

import { cn } from '@/utils/cn';

export const FormField = forwardRef(function FormField({
  as: Component,
  label,
  description,
  error,
  required,
  inputRef,
  className,
  ...props
}, forwardedRef) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  const describedBy = error
    ? `${id}-error`
    : description
      ? `${id}-description`
      : undefined;

  return (
    <div className={cn('space-y-2', className)}>
      <label className="text-sm font-medium text-foreground" htmlFor={id}>
        {label}
        {required ? <span className="ml-1 text-destructive">*</span> : null}
      </label>
      <Component
        aria-describedby={describedBy}
        aria-invalid={Boolean(error)}
        id={id}
        ref={inputRef ?? forwardedRef}
        {...props}
      />
      {error ? (
        <p aria-live="polite" className="text-xs text-destructive" id={`${id}-error`}>
          {error}
        </p>
      ) : description ? (
        <p className="text-xs text-muted-foreground" id={`${id}-description`}>
          {description}
        </p>
      ) : null}
    </div>
  );
});
