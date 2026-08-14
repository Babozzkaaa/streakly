import type { SQLiteDatabase } from 'expo-sqlite';

export async function checkInToday(
  db: SQLiteDatabase,
  goalId: number,
  todayISO: string,
): Promise<void> {
  await db.runAsync(
    `INSERT OR IGNORE INTO checkins (goal_id, date) VALUES (?, ?)`,
    goalId,
    todayISO,
  );
}

export async function getCheckinDates(
  db: SQLiteDatabase,
  goalId: number,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ date: string }>(
    `SELECT date FROM checkins WHERE goal_id = ? ORDER BY date ASC`,
    goalId,
  );
  return rows.map((row) => row.date);
}
