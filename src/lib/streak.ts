import type { Goal } from '../shared/types';

const DAY_MS = 86400000;

export function parseISO(dateISO: string): number {
  return Date.parse(`${dateISO}T00:00:00`);
}

export function addDays(dateISO: string, days: number): string {
  const date = new Date(parseISO(dateISO) + days * DAY_MS);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function diffDays(fromISO: string, toISO: string): number {
  return Math.round((parseISO(toISO) - parseISO(fromISO)) / DAY_MS);
}

export function endDate(goal: Goal): string {
  return addDays(goal.started_at, goal.duration_days - 1);
}

export function calcStreak(checkinDates: Set<string>, todayISO: string): number {
  let cursor = checkinDates.has(todayISO) ? todayISO : addDays(todayISO, -1);
  let streak = 0;
  while (checkinDates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function daysLeft(goal: Goal, todayISO: string): number {
  return diffDays(todayISO, endDate(goal)) + 1;
}

export function daysRemaining(
  goal: Goal,
  todayISO: string,
  doneToday: boolean,
): number {
  return daysLeft(goal, todayISO) - (doneToday ? 1 : 0);
}

export function isGoalDone(
  goal: Goal,
  checkinDates: Set<string>,
  todayISO: string,
): boolean {
  return todayISO > endDate(goal) && checkinDates.has(endDate(goal));
}

export function isGoalExpired(
  goal: Goal,
  checkinDates: Set<string>,
  todayISO: string,
): boolean {
  return todayISO > endDate(goal) && !checkinDates.has(endDate(goal));
}

export function longestStreak(checkinDates: Set<string>): number {
  let best = 0;
  for (const date of checkinDates) {
    if (checkinDates.has(addDays(date, -1))) {
      continue;
    }
    let length = 0;
    let cursor = date;
    while (checkinDates.has(cursor)) {
      length += 1;
      cursor = addDays(cursor, 1);
    }
    if (length > best) {
      best = length;
    }
  }
  return best;
}
