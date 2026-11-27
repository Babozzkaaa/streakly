import { useCallback, useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { getCheckinDates, getLineageCheckinDates, recordCheckin } from '../db';
import type { CheckinKind } from '../../../shared/types';

export function useCheckins() {
  const db = useSQLiteContext();
  const [datesByGoal, setDatesByGoal] = useState<Record<number, string[]>>({});
  const [slipsByGoal, setSlipsByGoal] = useState<Record<number, string[]>>({});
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
    const rows = await db.getAllAsync<{
      goal_id: number;
      date: string;
      kind: CheckinKind;
    }>(`SELECT goal_id, date, kind FROM checkins ORDER BY date ASC`);
    const clean: Record<number, string[]> = {};
    const slips: Record<number, string[]> = {};
    for (const row of rows) {
      const bucket = row.kind === 'slip' ? slips : clean;
      (bucket[row.goal_id] ??= []).push(row.date);
    }
    setDatesByGoal(clean);
    setSlipsByGoal(slips);
    return clean;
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
    async (goalId: number, todayISO: string, kind: CheckinKind = 'clean') => {
      await recordCheckin(db, goalId, todayISO, kind);
      await loadAllDates();
    },
    [db, loadAllDates],
  );

  const getDates = useCallback(
    (goalId: number): string[] => {
      return datesByGoal[goalId] ?? [];
    },
    [datesByGoal],
  );

  const getSlips = useCallback(
    (goalId: number): string[] => {
      return slipsByGoal[goalId] ?? [];
    },
    [slipsByGoal],
  );

  const loadLineageDates = useCallback(
    async (goalId: number) => {
      return getLineageCheckinDates(db, goalId);
    },
    [db],
  );

  return {
    loading,
    checkIn,
    loadDates,
    loadAllDates,
    getDates,
    getSlips,
    loadLineageDates,
  };
}
