import type { TrackerState } from '../shared/tracker';

export function restartTrackerGoal(current: TrackerState, id: string, nextId: string, today: string): TrackerState {
  const index = current.habits.findIndex((item) => item.id === id);
  const previous = current.habits[index];
  if (previous?.kind !== 'goal' || previous.archivedAt) {
    throw new Error('Only active timed goals can be restarted');
  }

  const habits = current.habits.slice();
  habits[index] = { ...previous, id: nextId, startDate: today, logs: {}, replacesGoalId: id };
  habits.push({ ...previous, archivedAt: today });
  return { ...current, habits };
}
