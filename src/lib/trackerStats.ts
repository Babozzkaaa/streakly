import type { TrackerHabit, TrackerTask } from '../shared/tracker';
import { addDays, calcStreak, diffDays } from './streak';

export function trackerStreak(habit: TrackerHabit, today: string) {
  if (habit.logs[today] === 'slip') return 0;
  const done = Object.keys(habit.logs).filter((date) => habit.logs[date] === 'done');
  return calcStreak(new Set(done), today);
}

export function habitCheckins(habit: TrackerHabit, month?: string) {
  return Object.entries(habit.logs).filter(
    ([date, value]) => value === 'done' && (!month || date.startsWith(month)),
  ).length;
}

export function trackerDaysLeft(habit: TrackerHabit, today: string) {
  return Math.max(0, (habit.targetDays ?? 0) - Math.max(0, diffDays(habit.startDate, today)));
}

export function todayStreakStatus(habit: TrackerHabit, today: string) {
  const days = trackerStreak(habit, today);
  const accent: 'sky' | 'coral' | undefined = days >= 8 ? 'sky' : days >= 4 ? 'coral' : undefined;
  return { days, accent };
}

export function todayGoalCountdown(habit: TrackerHabit, today: string) {
  const days = trackerDaysLeft(habit, today);
  const accent: 'dangerText' | 'amber' | undefined = days <= 3 ? 'dangerText' : days <= 7 ? 'amber' : undefined;
  return { days, accent };
}

export function recentDays(today: string, count: number) {
  return Array.from({ length: count }, (_, index) => addDays(today, index - count + 1));
}

export function todayTaskSummary(tasks: TrackerTask[], today: string, hideCompleted = false) {
  const due = tasks.filter((task) => task.dueDate === today);
  return {
    total: due.length,
    done: due.filter((task) => task.completed).length,
    visible: hideCompleted ? due.filter((task) => !task.completed) : due,
  };
}
