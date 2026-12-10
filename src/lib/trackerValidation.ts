import { previewScheduleDefaults, type PreviewScheduleKey, type TrackerState } from '../shared/tracker';
import { isISODate } from './trackerDates';

const colors = ['amber', 'emerald', 'coral', 'sky', 'rose', 'teal'];
const icons = ['target', 'sun', 'book', 'dumbbell', 'droplet', 'shield', 'pen'];
export function isPreviewTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function assertTrackerState(value: unknown): asserts value is TrackerState {
  const fail = (): never => {
    throw new Error('Invalid tracker backup');
  };
  if (!value || typeof value !== 'object') fail();
  const state = value as TrackerState;
  if (
    state.version !== 2 ||
    !Array.isArray(state.habits) ||
    !Array.isArray(state.tasks) ||
    !Array.isArray(state.notificationInbox) ||
    !state.notifications ||
    typeof state.notifications.enabled !== 'boolean' ||
    typeof state.notifications.milestoneEnabled !== 'boolean'
  )
    fail();
  if (
    state.notifications.exampleDismissed !== undefined &&
    typeof state.notifications.exampleDismissed !== 'boolean'
  )
    fail();
  if (state.hideCompletedTodayTasks !== undefined && typeof state.hideCompletedTodayTasks !== 'boolean')
    fail();
  if (state.previewSchedules !== undefined) {
    for (const key of Object.keys(previewScheduleDefaults) as PreviewScheduleKey[]) {
      const schedule = state.previewSchedules?.[key];
      if (!schedule || typeof schedule.enabled !== 'boolean' || !isPreviewTime(schedule.time)) fail();
    }
  }
  for (const habit of state.habits) {
    if (
      !habit ||
      typeof habit.id !== 'string' ||
      !habit.id ||
      typeof habit.title !== 'string' ||
      !habit.title.trim() ||
      !['habit', 'goal'].includes(habit.kind) ||
      !isISODate(habit.startDate) ||
      (habit.kind === 'goal'
        ? !Number.isInteger(habit.targetDays) || habit.targetDays! < 1 || habit.targetDays! > 365
        : habit.targetDays !== null) ||
      !colors.includes(habit.color) ||
      !icons.includes(habit.icon) ||
      !habit.logs ||
      typeof habit.logs !== 'object' ||
      Array.isArray(habit.logs)
    )
      fail();
    for (const [date, log] of Object.entries(habit.logs))
      if (!isISODate(date) || !['done', 'slip'].includes(log)) fail();
    if (habit.replacesGoalId !== undefined && (
      habit.kind !== 'goal' ||
      typeof habit.replacesGoalId !== 'string' ||
      !habit.replacesGoalId ||
      habit.replacesGoalId === habit.id
    )) fail();
    if (habit.archivedAt !== undefined && !isISODate(habit.archivedAt)) fail();
  }
  for (const task of state.tasks)
    if (
      !task ||
      typeof task.id !== 'string' ||
      !task.id ||
      typeof task.title !== 'string' ||
      !task.title.trim() ||
      !isISODate(task.dueDate) ||
      typeof task.completed !== 'boolean' ||
      (task.archivedAt !== undefined && !isISODate(task.archivedAt))
    )
      fail();
  for (const notification of state.notificationInbox)
    if (
      !notification ||
      typeof notification.goalId !== 'string' ||
      typeof notification.habitTitle !== 'string' ||
      typeof notification.unread !== 'boolean'
    )
      fail();
  const ids = [...state.habits, ...state.tasks].map((item) => item.id);
  if (new Set(ids).size !== ids.length) fail();
}
