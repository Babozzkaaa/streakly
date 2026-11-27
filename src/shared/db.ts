import type { SQLiteDatabase } from 'expo-sqlite';
import { pendingMigrations } from '../lib/migrations';

export const MIGRATIONS: string[] = [
  `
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
  `,
  `
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
  `
  ALTER TABLE checkins ADD COLUMN kind TEXT NOT NULL DEFAULT 'clean';
  `,
];

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  const current = row?.user_version ?? 0;
  const indexes = pendingMigrations(current, MIGRATIONS.length);
  if (indexes.length === 0) {
    return;
  }
  for (const index of indexes) {
    await db.execAsync(MIGRATIONS[index]);
  }
  await db.execAsync(`PRAGMA user_version = ${MIGRATIONS.length}`);
}
