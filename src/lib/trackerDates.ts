import type { DueBucket } from '../shared/tracker';
import { addDays, diffDays } from './streak';

export function isISODate(value: string): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function dueDateFor(today: string, due: DueBucket): string {
  return addDays(today, due === 'Tomorrow' ? 1 : due === 'This week' ? 7 : 0);
}

export function dueLabel(date: string, today: string): string {
  const delta = diffDays(today, date);
  if (delta === 0) return 'Today';
  if (delta === 1) return 'Tomorrow';
  if (delta >= 2 && delta <= 7) return 'This week';
  return date;
}
