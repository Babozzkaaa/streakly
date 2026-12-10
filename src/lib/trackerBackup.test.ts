import { createDemoTracker, parseTrackerBackup } from './trackerBackup';

const today = '2026-12-08';

test('round-trips the demo with all 13 archived records and dates relative to today', () => {
  const demo = createDemoTracker(today);
  expect(demo.habits).toHaveLength(17);
  expect(demo.tasks).toHaveLength(9);
  expect(demo.habits.filter((habit) => habit.archivedAt)).toHaveLength(10);
  expect(demo.habits[0].logs['2026-12-07']).toBe('done');
  expect(demo.tasks[0].dueDate).toBe(today);
  expect(parseTrackerBackup(JSON.stringify(demo), today)).toEqual(demo);
});

test('imports prototype backups with task due buckets and dated archive entries', () => {
  const result = parseTrackerBackup(
    JSON.stringify({
      habits: [],
      tasks: [{ id: 't1', title: 'Test', due: 'Tomorrow', completed: false }],
      archive: [
        {
          id: 'a1',
          originalId: 'h1',
          itemType: 'goal',
          title: 'Goal',
          color: 'amber',
          icon: 'target',
          targetDays: 10,
          startDate: '2026-11-01',
          archivedAt: 'Nov 25',
          logs: {},
        },
      ],
    }),
    today,
  );
  expect(result.tasks[0].dueDate).toBe('2026-12-09');
  expect(result.habits[0]).toMatchObject({ id: 'h1', archivedAt: '2026-11-25' });
});

test('rejects malformed or unknown backup structures and unsupported versions', () => {
  for (const payload of [
    '{',
    JSON.stringify({ habits: [], tasks: [{}], archive: [] }),
    JSON.stringify({ habits: [], tasks: [], archive: [], version: 9 }),
    JSON.stringify({ habits: [], tasks: [], archive: [{ id: 'a1', itemType: 'unknown' }] }),
  ]) {
    expect(() => parseTrackerBackup(payload, today)).toThrow();
  }
});

test('preserves the Today visibility preference and rejects non-boolean values', () => {
  const demo = createDemoTracker(today);
  const customized = { ...demo, hideCompletedTodayTasks: true };
  expect(parseTrackerBackup(JSON.stringify(customized), today)).toEqual(customized);
  expect(() =>
    parseTrackerBackup(JSON.stringify({ ...customized, hideCompletedTodayTasks: 'true' }), today),
  ).toThrow('Invalid tracker backup');
});

test('rejects imported check-ins outside the dates the app can log', () => {
  const backup = createDemoTracker(today);
  backup.habits[0].logs['2026-12-09'] = 'done';
  expect(() => parseTrackerBackup(JSON.stringify(backup), today)).toThrow('outside its habit dates');
  delete backup.habits[0].logs['2026-12-09'];
  backup.habits[0].logs['2026-09-01'] = 'slip';
  expect(() => parseTrackerBackup(JSON.stringify(backup), today)).toThrow('outside its habit dates');
});
