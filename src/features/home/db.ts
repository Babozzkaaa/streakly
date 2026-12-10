import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';
import type { TrackerState } from '../../shared/tracker';
import { assertTrackerState } from '../../lib/trackerValidation';

export async function updateTrackerState(
  db: SQLiteDatabase,
  change: (current: TrackerState) => TrackerState,
): Promise<TrackerState> {
  let next!: TrackerState;
  const write = async (txn: SQLiteDatabase) => {
    const row = await txn.getFirstAsync<{ payload: string }>(
      'SELECT payload FROM tracker_state WHERE id = 1',
    );
    if (!row) throw new Error('Tracker data is not initialized');
    const current: unknown = JSON.parse(row.payload);
    assertTrackerState(current);
    next = change(current);
    assertTrackerState(next);
    await txn.runAsync(
      'INSERT OR REPLACE INTO tracker_state (id, payload) VALUES (1, ?)',
      JSON.stringify(next),
    );
  };
  if (Platform.OS === 'web') await db.withTransactionAsync(() => write(db));
  else await db.withExclusiveTransactionAsync(write);
  return next;
}
