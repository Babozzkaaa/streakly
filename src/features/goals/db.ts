import type { SQLiteDatabase } from 'expo-sqlite';
import type { Goal } from '../../shared/types';
import { isGoalDone, isGoalExpired } from '../../lib/streak';
import { getCheckinDates } from '../checkins/db';

const GOAL_COLUMNS = `
  id,
  title,
  started_at,
  duration_days,
  restarted_count,
  replaces_goal_id,
  status,
  archived_at,
  created_at
`;

function mapGoal(row: {
  id: number;
  title: string;
  started_at: string;
  duration_days: number;
  restarted_count: number;
  replaces_goal_id: number | null;
  status: Goal['status'];
  archived_at: string | null;
  created_at: string;
}): Goal {
  return row;
}

export async function createGoal(
  db: SQLiteDatabase,
  params: { title: string; durationDays: number; todayISO: string },
): Promise<Goal> {
  const result = await db.runAsync(
    `INSERT INTO goals (title, started_at, duration_days) VALUES (?, ?, ?)`,
    params.title,
    params.todayISO,
    params.durationDays,
  );
  const goal = await getGoal(db, result.lastInsertRowId);
  if (goal === null) {
    throw new Error('Failed to create goal');
  }
  return goal;
}

export async function getActiveGoals(db: SQLiteDatabase): Promise<Goal[]> {
  const rows = await db.getAllAsync<{
    id: number;
    title: string;
    started_at: string;
    duration_days: number;
    restarted_count: number;
    replaces_goal_id: number | null;
    status: Goal['status'];
    archived_at: string | null;
    created_at: string;
  }>(
    `SELECT ${GOAL_COLUMNS}
     FROM goals
     WHERE status = 'active' AND archived_at IS NULL
     ORDER BY created_at ASC`,
  );
  return rows.map(mapGoal);
}

export async function getGoal(
  db: SQLiteDatabase,
  id: number,
): Promise<Goal | null> {
  const row = await db.getFirstAsync<{
    id: number;
    title: string;
    started_at: string;
    duration_days: number;
    restarted_count: number;
    replaces_goal_id: number | null;
    status: Goal['status'];
    archived_at: string | null;
    created_at: string;
  }>(
    `SELECT ${GOAL_COLUMNS}
     FROM goals
     WHERE id = ?`,
    id,
  );
  return row === null || row === undefined ? null : mapGoal(row);
}

export async function archiveGoal(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync(
    `UPDATE goals
     SET status = 'archived', archived_at = datetime('now','localtime')
     WHERE id = ?`,
    id,
  );
}

export async function getArchivedGoals(db: SQLiteDatabase): Promise<Goal[]> {
  const rows = await db.getAllAsync<{
    id: number;
    title: string;
    started_at: string;
    duration_days: number;
    restarted_count: number;
    replaces_goal_id: number | null;
    status: Goal['status'];
    archived_at: string | null;
    created_at: string;
  }>(
    `SELECT ${GOAL_COLUMNS}
     FROM goals
     WHERE status IN ('archived','done')
     ORDER BY archived_at DESC`,
  );
  return rows.map(mapGoal);
}

export async function restartGoal(
  db: SQLiteDatabase,
  id: number,
  todayISO: string,
): Promise<Goal> {
  let newGoal: Goal | null = null;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const oldGoal = await getGoal(txn, id);
    if (oldGoal === null) {
      throw new Error('Goal not found');
    }
    await txn.runAsync(
      `UPDATE goals
       SET status = 'archived', archived_at = datetime('now','localtime')
       WHERE id = ?`,
      oldGoal.id,
    );
    const result = await txn.runAsync(
      `INSERT INTO goals (title, started_at, duration_days, restarted_count, replaces_goal_id)
       VALUES (?, ?, ?, ?, ?)`,
      oldGoal.title,
      todayISO,
      oldGoal.duration_days,
      oldGoal.restarted_count + 1,
      oldGoal.id,
    );
    newGoal = await getGoal(txn, result.lastInsertRowId);
  });
  if (newGoal === null) {
    throw new Error('Failed to restart goal');
  }
  return newGoal;
}

export async function restoreGoal(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync(
    `UPDATE goals SET status = 'active', archived_at = NULL WHERE id = ?`,
    id,
  );
}

export async function deleteGoalPermanently(
  db: SQLiteDatabase,
  id: number,
): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      `UPDATE goals SET replaces_goal_id = NULL WHERE replaces_goal_id = ?`,
      id,
    );
    await txn.runAsync(`DELETE FROM checkins WHERE goal_id = ?`, id);
    await txn.runAsync(`DELETE FROM goals WHERE id = ?`, id);
  });
}

export async function renameGoal(
  db: SQLiteDatabase,
  id: number,
  title: string,
): Promise<void> {
  await db.runAsync(`UPDATE goals SET title = ? WHERE id = ?`, title, id);
}

export async function applyAutoStatus(
  db: SQLiteDatabase,
  todayISO: string,
): Promise<void> {
  const activeGoals = await getActiveGoals(db);
  for (const goal of activeGoals) {
    const checkinDates = new Set(await getCheckinDates(db, goal.id));
    if (isGoalDone(goal, checkinDates, todayISO)) {
      await db.runAsync(
        `UPDATE goals
         SET status = 'done', archived_at = datetime('now','localtime')
         WHERE id = ?`,
        goal.id,
      );
    } else if (isGoalExpired(goal, checkinDates, todayISO)) {
      await db.runAsync(
        `UPDATE goals
         SET status = 'archived', archived_at = datetime('now','localtime')
         WHERE id = ?`,
        goal.id,
      );
    }
  }
}
