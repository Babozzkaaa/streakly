import { habitCheckins } from './trackerStats';
import type { TrackerHabit, TrackerNotification, TrackerPreferences } from '../shared/tracker';

function complete(habit: TrackerHabit): boolean {
  return habit.kind === 'goal' && habit.targetDays !== null && habitCheckins(habit) >= habit.targetDays;
}

export function reconcileGoalNotification(
  inbox: TrackerNotification[],
  previous: TrackerHabit,
  next: TrackerHabit,
  preferences: TrackerPreferences,
): TrackerNotification[] {
  if (!complete(next)) return inbox.filter((item) => item.goalId !== next.id);
  if (inbox.some((item) => item.goalId === next.id)) {
    return inbox.map((item) => (item.goalId === next.id ? { ...item, habitTitle: next.title } : item));
  }
  if (complete(previous) || !preferences.enabled || !preferences.milestoneEnabled) return inbox;
  return [{ goalId: next.id, habitTitle: next.title, unread: true }, ...inbox];
}
