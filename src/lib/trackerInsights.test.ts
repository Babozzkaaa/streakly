import { getTrackerInsights } from './trackerInsights';
import type { TrackerHabit } from '../shared/tracker';

const habit: TrackerHabit = {
  id: 'h1',
  title: 'Walk',
  kind: 'habit',
  startDate: '2026-11-01',
  targetDays: null,
  color: 'sky',
  icon: 'sun',
  logs: { '2026-12-06': 'done', '2026-12-07': 'done', '2026-12-08': 'slip' },
};

test('tracks slips, selected day completion, momentum and the next streak milestone', () => {
  const data = getTrackerInsights([habit], '2026-12-08', 7);
  expect(data).toMatchObject({ total: 2, consistency: 29, momentum: 50 });
  expect(data.rows[0]).toMatchObject({ count: 2, streak: 0, tone: 'Slipped today' });
  expect(data.days[6]).toMatchObject({ date: '2026-12-08', count: 0, slips: 1 });
  expect(data.milestone).toMatchObject({ target: 7, away: 7 });
});

test('a missing check-in today preserves yesterday’s streak', () => {
  const { '2026-12-08': _slip, ...logs } = habit.logs;
  const data = getTrackerInsights([{ ...habit, logs }], '2026-12-08', 30);
  expect(data.best?.streak).toBe(2);
  expect(data.milestone?.away).toBe(5);
});

test('empty data reports zero completion without creating a milestone', () => {
  expect(getTrackerInsights([], '2026-12-08', 7)).toMatchObject({
    total: 0,
    consistency: 0,
    momentum: 0,
    milestone: null,
  });
});
