import type { SQLiteDatabase } from 'expo-sqlite';
import { updateTrackerState } from '../db';
import { createSerialQueue } from './serialQueue';
import type { TrackerHabit, TrackerState } from '../../../shared/tracker';
import { restartTrackerGoal } from '../../../lib/trackerGoals';

const initial: TrackerState = {
  version: 2,
  habits: [],
  tasks: [],
  notificationInbox: [],
  notifications: { enabled: true, milestoneEnabled: true },
};

function fakeDb(start = initial) {
  let payload = JSON.stringify(start);
  let failWrite = false;
  const db = {
    async withExclusiveTransactionAsync(work: (txn: unknown) => Promise<void>) {
      let pending = payload;
      const txn = {
        async getFirstAsync() {
          return { payload: pending };
        },
        async runAsync(_sql: string, value: string) {
          if (failWrite) throw new Error('write failed');
          pending = value;
        },
      };
      await work(txn);
      payload = pending;
    },
  } as unknown as SQLiteDatabase;
  return {
    db,
    read: () => JSON.parse(payload) as TrackerState,
    fail: () => {
      failWrite = true;
    },
  };
}

describe('tracker writes', () => {
  it.each(['2026-12-03', '2027-01-03'])('restarts a timed goal on %s and preserves its archived attempt', async (today) => {
    const goal: TrackerHabit = {
      id: 'old-goal', title: 'Reading challenge', kind: 'goal', startDate: '2026-12-01',
      targetDays: 7, color: 'sky', icon: 'book', logs: { '2026-12-02': 'done' },
    };
    const other: TrackerHabit = { ...goal, id: 'other', kind: 'habit', targetDays: null };
    const storage = fakeDb({ ...initial, habits: [goal, other] });
    const next = await updateTrackerState(storage.db, (state) => restartTrackerGoal(state, goal.id, 'new-goal', today));
    expect(next.habits).toEqual([
      { ...goal, id: 'new-goal', startDate: today, logs: {}, replacesGoalId: goal.id },
      other,
      { ...goal, archivedAt: today },
    ]);
    expect(storage.read()).toEqual(next);
    await expect(updateTrackerState(storage.db, (state) => restartTrackerGoal(state, goal.id, 'duplicate', today)))
      .rejects.toThrow('Only active timed goals can be restarted');
    await expect(updateTrackerState(storage.db, (state) => restartTrackerGoal(state, other.id, 'duplicate', today)))
      .rejects.toThrow('Only active timed goals can be restarted');
    storage.fail();
    await expect(updateTrackerState(storage.db, (state) => restartTrackerGoal(state, 'new-goal', 'failed', today)))
      .rejects.toThrow('write failed');
    expect(storage.read()).toEqual(next);
  });

  it('writes from the latest persisted state and leaves it intact when persistence fails', async () => {
    const storage = fakeDb();
    const next = await updateTrackerState(storage.db, (current) => ({
      ...current,
      notifications: { ...current.notifications, enabled: false },
    }));
    expect(next.notifications.enabled).toBe(false);
    expect(storage.read().notifications.enabled).toBe(false);
    storage.fail();
    await expect(
      updateTrackerState(storage.db, (current) => ({
        ...current,
        notifications: { ...current.notifications, enabled: true },
      })),
    ).rejects.toThrow('write failed');
    expect(storage.read().notifications.enabled).toBe(false);
  });

  it('serializes queued changes and continues after a rejected write', async () => {
    const queue = createSerialQueue();
    const order: string[] = [];
    let release!: () => void;
    const first = queue.run(async () => {
      order.push('first-start');
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      order.push('first-end');
    });
    const failed = queue.run(async () => {
      order.push('failed');
      throw new Error('expected');
    });
    const last = queue.run(async () => {
      order.push('last');
    });
    await Promise.resolve();
    expect(order).toEqual(['first-start']);
    release();
    await Promise.all([first, failed.catch(() => undefined), last]);
    expect(order).toEqual(['first-start', 'first-end', 'failed', 'last']);
  });
});
