import type { SQLiteDatabase } from 'expo-sqlite';
import type { CheckinKind } from '../../shared/types';

export async function recordCheckin(
  db: SQLiteDatabase,
  goalId: number,
  todayISO: string,
  kind: CheckinKind,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO checkins (goal_id, date, kind) VALUES (?, ?, ?)
     ON CONFLICT(goal_id, date) DO UPDATE SET kind = excluded.kind`,
    goalId,
    todayISO,
    kind,
  );
}

export async function getCheckins(
  db: SQLiteDatabase,
  goalId: number,
): Promise<{ date: string; kind: CheckinKind }[]> {
  return db.getAllAsync<{ date: string; kind: CheckinKind }>(
    `SELECT date, kind FROM checkins WHERE goal_id = ? ORDER BY date ASC`,
    goalId,
  );
}

export async function getCheckinDates(
  db: SQLiteDatabase,
  goalId: number,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ date: string }>(
    `SELECT date FROM checkins
     WHERE goal_id = ? AND kind = 'clean'
     ORDER BY date ASC`,
    goalId,
  );
  return rows.map((row) => row.date);
}

export async function getLineageCheckinDates(
  db: SQLiteDatabase,
  goalId: number,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ date: string }>(
    `WITH RECURSIVE lineage(id) AS (
       SELECT ?
       UNION
       SELECT g.replaces_goal_id
       FROM goals g
       JOIN lineage l ON g.id = l.id
       WHERE g.replaces_goal_id IS NOT NULL
     )
     SELECT date FROM checkins
     WHERE goal_id IN (SELECT id FROM lineage) AND kind = 'clean'
     ORDER BY date ASC`,
    goalId,
  );
  return rows.map((row) => row.date);
}
