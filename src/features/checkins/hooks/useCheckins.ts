import { useCallback, useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { checkInToday, getCheckinDates } from '../db';

export function useCheckins() {
  const db = useSQLiteContext();
  const [datesByGoal, setDatesByGoal] = useState<Record<number, string[]>>({});
  const [loading, setLoading] = useState(true);

  const loadDates = useCallback(
    async (goalId: number) => {
      const dates = await getCheckinDates(db, goalId);
      setDatesByGoal((current) => ({ ...current, [goalId]: dates }));
      return dates;
    },
    [db],
  );

  const loadAllDates = useCallback(async () => {
    const rows = await db.getAllAsync<{ goal_id: number; date: string }>(
      `SELECT goal_id, date FROM checkins ORDER BY date ASC`,
    );
    const entries: Record<number, string[]> = {};
    for (const row of rows) {
      (entries[row.goal_id] ??= []).push(row.date);
    }
    setDatesByGoal(entries);
    return entries;
  }, [db]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (mounted) {
        await loadAllDates();
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadAllDates]);

  const checkIn = useCallback(
    async (goalId: number, todayISO: string) => {
      await checkInToday(db, goalId, todayISO);
      const dates = await getCheckinDates(db, goalId);
      setDatesByGoal((current) => ({ ...current, [goalId]: dates }));
    },
    [db],
  );

  const getDates = useCallback(
    (goalId: number): string[] => {
      return datesByGoal[goalId] ?? [];
    },
    [datesByGoal],
  );

  return { loading, checkIn, loadDates, loadAllDates, getDates };
}
