import type { SQLiteDatabase } from 'expo-sqlite';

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
`;

export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(DDL);
}
