import type { TrackerState } from '../shared/tracker';
import { trackerStreak } from './trackerStats';

export function getPreviewSamples(state: TrackerState, today: string) {
  const active = state.habits.filter((habit) => !habit.archivedAt);
  const due = state.tasks.filter((task) => !task.archivedAt && task.dueDate === today);
  const open = active.filter((habit) => habit.logs[today] === undefined);
  const prioritized = open.map((habit) => ({ habit, streak: trackerStreak(habit, today) }));
  const atRisk = [...prioritized]
    .sort((left, right) => right.streak - left.streak)
    .find((item) => item.streak > 0);
  const firstHabit = [...prioritized].sort(
    (left, right) =>
      Number(right.habit.kind === 'goal') - Number(left.habit.kind === 'goal') ||
      right.streak - left.streak,
  )[0]?.habit;
  const remainingTasks = due.filter((task) => !task.completed).length;
  const completed =
    active.filter((habit) => habit.logs[today] === 'done').length + due.length - remainingTasks;
  const total = active.length + due.length;
  const left = total - completed;
  const goal = active.find((habit) => habit.kind === 'goal');
  const logAction = firstHabit ? `Check In ${firstHabit.title}` : 'Open Today';

  return {
    risk: atRisk
      ? {
          title: `Don’t lose your ${atRisk.streak}-day streak!`,
          body: `${atRisk.habit.title} needs a check-in before midnight.`,
          actions: [`Check In ${atRisk.habit.title}`, 'Log Slip'],
        }
      : {
          title: 'No active streak at risk',
          body: 'Check the matrix for today’s habit activity.',
          actions: ['Open Matrix'],
        },
    evening: {
      title: `Evening check: ${completed}/${total} completed`,
      body: left
        ? 'Review open items before winding down.'
        : 'Every habit and due task for today is logged.',
      actions: [left ? logAction : 'View Insights', 'Remind in 1h'],
    },
    morning: {
      title: left ? `Good morning · ${left} items left today` : 'Morning check complete',
      body: firstHabit
        ? `Start with ${firstHabit.title}.`
        : `${remainingTasks} tasks waiting on today’s list.`,
      actions: [logAction, 'Remind in 1h'],
    },
    milestone: {
      title: 'Goal completed',
      body: `You logged every day required for ${goal?.title ?? 'your timed goal'}.`,
      actions: ['View Goals'],
    },
  };
}
