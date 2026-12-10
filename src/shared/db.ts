import type { SQLiteDatabase } from 'expo-sqlite';
import type { TrackerState } from './tracker';
import { assertTrackerState } from '../lib/trackerValidation';

const DDL = `
CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  started_at TEXT NOT NULL,
  duration_days INTEGER NOT NULL CHECK (duration_days BETWEEN 1 AND 365),
  restarted_count INTEGER DEFAULT 0,
  replaces_goal_id INTEGER REFERENCES goals(id),
  status TEXT DEFAULT 'active' CHECK (status IN ('active','done','archived')),
  archived_at TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now','localtime')),
  UNIQUE(goal_id, date)
);
CREATE INDEX IF NOT EXISTS idx_goals_status ON goals(status);
CREATE TABLE IF NOT EXISTS tracker_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tracker_migrations (
  name TEXT PRIMARY KEY
);
`;

const EMPTY_STATE: TrackerState = {
  version: 2,
  habits: [],
  tasks: [],
  notificationInbox: [],
  notifications: { enabled: true, milestoneEnabled: true },
};

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(DDL);
  await db.withTransactionAsync(async () => {
    const saved = await db.getFirstAsync<{ payload: string }>(
      'SELECT payload FROM tracker_state WHERE id = 1',
    );
    if (saved) {
      const parsed: unknown = JSON.parse(saved.payload);
      assertTrackerState(parsed);
      return;
    }
    const migrated = await db.getFirstAsync<{ name: string }>(
      "SELECT name FROM tracker_migrations WHERE name = 'v1-goals'",
    );
    const state = migrated ? EMPTY_STATE : await migrateV1(db);
    await db.runAsync('INSERT INTO tracker_state (id, payload) VALUES (1, ?)', JSON.stringify(state));
    await db.runAsync("INSERT OR IGNORE INTO tracker_migrations (name) VALUES ('v1-goals')");
  });
}

async function migrateV1(db: SQLiteDatabase): Promise<TrackerState> {
  const goals = await db.getAllAsync<{
    id: number;
    title: string;
    started_at: string;
    duration_days: number;
    status: string;
    archived_at: string | null;
  }>('SELECT id, title, started_at, duration_days, status, archived_at FROM goals ORDER BY id');
  const logs = await db.getAllAsync<{ goal_id: number; date: string }>(
    'SELECT goal_id, date FROM checkins ORDER BY date',
  );
  const logsByGoal: Record<number, Record<string, 'done'>> = {};
  for (const { goal_id, date } of logs) (logsByGoal[goal_id] ??= {})[date] = 'done';
  return {
    ...EMPTY_STATE,
    habits: goals.map((goal) => ({
      id: String(goal.id),
      title: goal.title,
      kind: 'goal' as const,
      startDate: goal.started_at,
      targetDays: goal.duration_days,
      color: 'amber' as const,
      icon: 'target' as const,
      logs: logsByGoal[goal.id] ?? {},
      ...(['done', 'archived'].includes(goal.status) || goal.archived_at
        ? { archivedAt: goal.archived_at?.slice(0, 10) ?? goal.started_at }
        : {}),
    })),
  };
}
