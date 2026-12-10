import { reconcileGoalNotification } from './trackerNotifications';
import type { TrackerHabit, TrackerNotification } from '../shared/tracker';

const goal: TrackerHabit = {
  id: 'g1',
  title: 'Old title',
  kind: 'goal',
  startDate: '2026-12-01',
  targetDays: 2,
  color: 'amber',
  icon: 'target',
  logs: { '2026-12-01': 'done', '2026-12-02': 'done' },
};
const preferences = { enabled: true, milestoneEnabled: true };

describe('reconcileGoalNotification', () => {
  it('updates the existing notice title without creating a duplicate', () => {
    const inbox: TrackerNotification[] = [{ goalId: 'g1', habitTitle: 'Old title', unread: false }];
    expect(reconcileGoalNotification(inbox, goal, { ...goal, title: 'New title' }, preferences)).toEqual(
      [{ goalId: 'g1', habitTitle: 'New title', unread: false }],
    );
  });

  it('creates one notice when an edit lowers the target across existing done logs', () => {
    const before = { ...goal, targetDays: 3 };
    const after = { ...goal, targetDays: 2 };
    expect(reconcileGoalNotification([], before, after, preferences)).toEqual([
      { goalId: 'g1', habitTitle: 'Old title', unread: true },
    ]);
  });

  it('removes a notice when the edited goal is no longer complete', () => {
    const inbox: TrackerNotification[] = [{ goalId: 'g1', habitTitle: 'Old title', unread: true }];
    expect(reconcileGoalNotification(inbox, goal, { ...goal, targetDays: 3 }, preferences)).toEqual([]);
  });
});

it('does not recreate a dismissed notice for a goal that was already complete', () => {
  expect(reconcileGoalNotification([], goal, { ...goal, targetDays: 1 }, preferences)).toEqual([]);
});

it('creates a notice when a new check-in crosses the goal target', () => {
  const previous = { ...goal, logs: { '2026-12-01': 'done' as const } };
  expect(reconcileGoalNotification([], previous, goal, preferences)).toEqual([
    { goalId: 'g1', habitTitle: 'Old title', unread: true },
  ]);
  expect(reconcileGoalNotification([], previous, goal, { ...preferences, enabled: false })).toEqual([]);
});
