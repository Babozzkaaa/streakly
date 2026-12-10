import type { TrackerHabit, TrackerTask } from '../shared/tracker';
import { todayGoalCountdown, todayStreakStatus, todayTaskSummary } from './trackerStats';

const goal: TrackerHabit = {
  id: 'goal',
  title: 'Winter goal',
  kind: 'goal',
  startDate: '2026-12-28',
  targetDays: 10,
  color: 'amber',
  icon: 'target',
  logs: {
    '2026-12-28': 'done',
    '2026-12-29': 'done',
    '2026-12-30': 'done',
    '2026-12-31': 'done',
  },
};

test('unlocks the streak highlight after four consecutive dates, including across a year boundary', () => {
  expect(todayStreakStatus(goal, '2026-12-30')).toEqual({ days: 3, accent: undefined });
  expect(todayStreakStatus(goal, '2026-12-31')).toEqual({ days: 4, accent: 'coral' });
  expect(todayStreakStatus(goal, '2027-01-01')).toEqual({ days: 4, accent: 'coral' });

  const continued: TrackerHabit = {
    ...goal,
    logs: { ...goal.logs, '2027-01-01': 'done', '2027-01-02': 'done', '2027-01-03': 'done', '2027-01-04': 'done' },
  };
  expect(todayStreakStatus(continued, '2027-01-03')).toEqual({ days: 7, accent: 'coral' });
  expect(todayStreakStatus(continued, '2027-01-04')).toEqual({ days: 8, accent: 'sky' });
});

test('drops the streak highlight after a missed day or a recorded slip', () => {
  expect(todayStreakStatus(goal, '2027-01-02')).toEqual({ days: 0, accent: undefined });
  const slipped: TrackerHabit = { ...goal, logs: { ...goal.logs, '2027-01-01': 'slip' } };
  expect(todayStreakStatus(slipped, '2027-01-01')).toEqual({ days: 0, accent: undefined });
  const restarted: TrackerHabit = { ...slipped, logs: { ...slipped.logs, '2027-01-02': 'done' } };
  expect(todayStreakStatus(restarted, '2027-01-02')).toEqual({ days: 1, accent: undefined });
});

test('changes countdown colors by calendar days remaining, even without new check-ins', () => {
  expect(todayGoalCountdown(goal, '2026-12-30')).toEqual({ days: 8, accent: undefined });
  expect(todayGoalCountdown(goal, '2026-12-31')).toEqual({ days: 7, accent: 'amber' });
  expect(todayGoalCountdown(goal, '2027-01-03')).toEqual({ days: 4, accent: 'amber' });
  expect(todayGoalCountdown(goal, '2027-01-04')).toEqual({ days: 3, accent: 'dangerText' });
  expect(todayGoalCountdown(goal, '2027-01-08')).toEqual({ days: 0, accent: 'dangerText' });
});

test('hides completed Today rows only when requested and still counts them in progress', () => {
  const today = '2026-12-10';
  const pending: TrackerTask = { id: '1', title: 'Pending', dueDate: today, completed: false };
  const done: TrackerTask = { ...pending, id: '2', title: 'Done', completed: true };
  const tasks = [pending, done, { ...pending, id: '3', dueDate: '2026-12-11' }];

  expect(todayTaskSummary(tasks, today)).toEqual({ total: 2, done: 1, visible: [pending, done] });
  expect(todayTaskSummary(tasks, today, true)).toEqual({ total: 2, done: 1, visible: [pending] });
  expect(todayTaskSummary([done], today, true)).toEqual({ total: 1, done: 1, visible: [] });
});
