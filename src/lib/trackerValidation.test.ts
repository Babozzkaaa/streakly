import { assertTrackerState } from './trackerValidation';
import type { TrackerState } from '../shared/tracker';

const state: TrackerState = {
  version: 2,
  habits: [],
  tasks: [],
  notificationInbox: [],
  notifications: { enabled: true, milestoneEnabled: false },
};

describe('assertTrackerState', () => {
  it('accepts a native V2 state', () => expect(() => assertTrackerState(state)).not.toThrow());
  it('rejects invalid log values before replacement', () => {
    expect(() =>
      assertTrackerState({
        ...state,
        habits: [
          {
            id: '1',
            title: 'Goal',
            kind: 'goal',
            startDate: '2026-12-08',
            targetDays: 1,
            color: 'amber',
            icon: 'target',
            logs: { '2026-12-08': 'missed' },
          },
        ],
      }),
    ).toThrow('Invalid tracker backup');
  });
  it('rejects invalid calendar dates', () => {
    expect(() =>
      assertTrackerState({
        ...state,
        tasks: [{ id: '1', title: 'Task', dueDate: '2026-02-30', completed: false }],
      }),
    ).toThrow('Invalid tracker backup');
  });
});
