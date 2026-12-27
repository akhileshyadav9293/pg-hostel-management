import { cn } from '@/utils/cn';

import { initials } from '../utils/residentHelpers';

export function ResidentAvatar({ resident, className, size = 'md' }) {
  return resident?.profilePhoto ? (
    <img
      alt={resident.fullName}
      className={cn(
        'rounded-full object-cover',
        size === 'lg' ? 'size-20' : size === 'sm' ? 'size-9' : 'size-11',
        className,
      )}
      src={resident.profilePhoto}
    />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary',
        size === 'lg' ? 'size-20 text-xl' : size === 'sm' ? 'size-9 text-xs' : 'size-11 text-sm',
        className,
      )}
    >
      {initials(resident?.fullName)}
    </span>
  );
}
