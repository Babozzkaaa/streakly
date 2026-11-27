import { Directory, File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { deleteDatabaseAsync, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { initDatabase } from '../../shared/db';
import type { Goal, Checkin } from '../../shared/types';

export type ImportResult = 'imported' | 'cancelled' | 'invalid';

interface SettingRow {
  key: string;
  value: string;
}

function isGoalRow(row: unknown): row is Goal {
  const g = row as Goal;
  return (
    typeof g?.id === 'number' &&
    typeof g?.title === 'string' &&
    typeof g?.started_at === 'string' &&
    typeof g?.duration_days === 'number' &&
    typeof g?.restarted_count === 'number' &&
    (g?.replaces_goal_id === null || typeof g?.replaces_goal_id === 'number') &&
    (g?.status === 'active' || g?.status === 'done' || g?.status === 'archived') &&
    (g?.archived_at === null || typeof g?.archived_at === 'string') &&
    typeof g?.created_at === 'string'
  );
}

function isCheckinRow(row: unknown): row is Checkin {
  const ck = row as Checkin;
  return (
    typeof ck?.id === 'number' &&
    typeof ck?.goal_id === 'number' &&
    typeof ck?.date === 'string' &&
    (ck?.kind === 'clean' || ck?.kind === 'slip') &&
    typeof ck?.created_at === 'string'
  );
}

function isSettingRow(row: unknown): row is SettingRow {
  const s = row as SettingRow;
  return typeof s?.key === 'string' && typeof s?.value === 'string';
}

export async function importDatabase(liveDb: SQLiteDatabase): Promise<ImportResult> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
  });
  if (picked.canceled || picked.assets.length === 0) {
    return 'cancelled';
  }

  const tempName = `import-${Date.now()}.db`;
  const tempFile = new File(new Directory(Paths.document, 'SQLite'), tempName);

  let tempDb: SQLiteDatabase | null = null;
  try {
    new File(picked.assets[0].uri).copy(tempFile);

    tempDb = await openDatabaseAsync(tempName);

    const tables = await tempDb.getAllAsync<{ name: string }>(
      `SELECT name FROM sqlite_master
       WHERE type = 'table' AND name IN ('goals', 'checkins')`,
    );
    if (tables.length < 2) {
      return 'invalid';
    }

    await initDatabase(tempDb);

    const goalRows = await tempDb.getAllAsync<unknown>(
      `SELECT id, title, started_at, duration_days, restarted_count, replaces_goal_id, status, archived_at, created_at
       FROM goals ORDER BY id ASC`,
    );
    const checkinRows = await tempDb.getAllAsync<unknown>(
      `SELECT id, goal_id, date, kind, created_at FROM checkins ORDER BY id ASC`,
    );
    const settingRows = await tempDb.getAllAsync<unknown>(`SELECT key, value FROM settings`);

    if (
      !goalRows.every(isGoalRow) ||
      !checkinRows.every(isCheckinRow) ||
      !settingRows.every(isSettingRow)
    ) {
      return 'invalid';
    }

    const goals = goalRows as Goal[];
    const checkins = checkinRows as Checkin[];
    const settings = settingRows as SettingRow[];

    await liveDb.withExclusiveTransactionAsync(async (txn) => {
      await txn.execAsync(`DELETE FROM checkins`);
      await txn.execAsync(`DELETE FROM goals`);
      await txn.execAsync(`DELETE FROM settings`);

      for (const g of goals) {
        await txn.runAsync(
          `INSERT INTO goals (id, title, started_at, duration_days, restarted_count, replaces_goal_id, status, archived_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          g.id,
          g.title,
          g.started_at,
          g.duration_days,
          g.restarted_count,
          g.replaces_goal_id,
          g.status,
          g.archived_at,
          g.created_at,
        );
      }
      for (const ck of checkins) {
        await txn.runAsync(
          `INSERT INTO checkins (id, goal_id, date, kind, created_at) VALUES (?, ?, ?, ?, ?)`,
          ck.id,
          ck.goal_id,
          ck.date,
          ck.kind,
          ck.created_at,
        );
      }
      for (const s of settings) {
        await txn.runAsync(`INSERT INTO settings (key, value) VALUES (?, ?)`, s.key, s.value);
      }
    });
  } catch {
    return 'invalid';
  } finally {
    if (tempDb !== null) {
      await tempDb.closeAsync();
    }
    await deleteDatabaseAsync(tempName).catch(() => undefined);
    if (tempFile.exists) {
      tempFile.delete();
    }
  }
  return 'imported';
}
