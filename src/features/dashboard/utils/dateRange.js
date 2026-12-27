import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  format,
  isLastDayOfMonth,
  isValid,
  parseISO,
  startOfMonth,
  subDays,
  subMonths,
} from 'date-fns';

import { formatDate } from '@/utils/date';

export function toDateKey(date) {
  return format(date, 'yyyy-MM-dd');
}

export function isDateKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && isValid(parseISO(value));
}

export function isWithin(date, start, end) {
  return date >= start && date <= end;
}

/** The same point one month earlier, keeping month ends aligned. */
export function previousMonthDate(dateKey) {
  const date = parseISO(dateKey);
  const previous = subMonths(date, 1);
  return toDateKey(isLastDayOfMonth(date) ? endOfMonth(previous) : previous);
}

function clamp(value, min, max) {
  if (value < min) return min;
  return value > max ? max : value;
}

/**
 * Turns a preset into inclusive `yyyy-MM-dd` bounds, plus the comparable
 * period immediately before it.
 */
export function resolveDateRange({ datePreset, customFrom, customTo }, todayKey, minKey) {
  const today = parseISO(todayKey);
  let start = todayKey;
  let end = todayKey;
  let previousStart;
  let previousEnd;
  let comparisonLabel;

  switch (datePreset) {
    case 'today':
      comparisonLabel = 'vs yesterday';
      break;
    case 'last7':
      start = toDateKey(subDays(today, 6));
      comparisonLabel = 'vs previous 7 days';
      break;
    case 'last30':
      start = toDateKey(subDays(today, 29));
      comparisonLabel = 'vs previous 30 days';
      break;
    case 'lastMonth': {
      const lastMonth = subMonths(today, 1);
      start = toDateKey(startOfMonth(lastMonth));
      end = toDateKey(endOfMonth(lastMonth));
      previousStart = toDateKey(startOfMonth(subMonths(today, 2)));
      previousEnd = toDateKey(endOfMonth(subMonths(today, 2)));
      comparisonLabel = 'vs month before';
      break;
    }
    case 'custom': {
      const first = isDateKey(customFrom) ? customFrom : todayKey;
      const second = isDateKey(customTo) ? customTo : todayKey;
      const [from, to] = first <= second ? [first, second] : [second, first];
      start = clamp(from, minKey, todayKey);
      end = clamp(to, minKey, todayKey);
      comparisonLabel = 'vs previous period';
      break;
    }
    default:
      start = toDateKey(startOfMonth(today));
      previousStart = toDateKey(startOfMonth(subMonths(today, 1)));
      previousEnd = previousMonthDate(todayKey);
      comparisonLabel = 'vs last month';
  }

  if (!previousStart) {
    const length = differenceInCalendarDays(parseISO(end), parseISO(start)) + 1;
    previousEnd = toDateKey(addDays(parseISO(start), -1));
    previousStart = toDateKey(addDays(parseISO(start), -length));
  }

  return {
    start,
    end,
    previousStart,
    previousEnd,
    comparisonLabel,
    label: start === end ? formatDate(start) : `${formatDate(start)} – ${formatDate(end)}`,
  };
}
