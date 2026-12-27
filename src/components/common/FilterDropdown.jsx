import { ChevronDown } from 'lucide-react';

import { Select } from '@/components/ui/Select';

export function FilterDropdown({ label, options, ...props }) {
  return (
    <div className="relative min-w-40">
      {label ? <span className="sr-only">{label}</span> : null}
      <Select aria-label={label} className="appearance-none pr-9" {...props}>
        {options.map((option) => {
          const value = typeof option === 'string' ? option : option.value;
          const optionLabel = typeof option === 'string' ? option : option.label;
          return (
            <option key={value} value={value}>
              {optionLabel}
            </option>
          );
        })}
      </Select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
