import { useCallback, useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import type { Goal } from '../../../shared/types';
import {
  applyAutoStatus,
  archiveGoal,
  createGoal,
  deleteGoalPermanently,
  getActiveGoals,
  getArchivedGoals,
  getGoal,
  renameGoal,
  restartGoal,
  restoreGoal,
} from '../db';

export function useGoals() {
  const db = useSQLiteContext();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [archived, setArchived] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);

  const loadGoals = useCallback(async () => {
    const [active, archivedGoals] = await Promise.all([
      getActiveGoals(db),
      getArchivedGoals(db),
    ]);
    setGoals(active);
    setArchived(archivedGoals);
  }, [db]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [active, archivedGoals] = await Promise.all([
        getActiveGoals(db),
        getArchivedGoals(db),
      ]);
      if (mounted) {
        setGoals(active);
        setArchived(archivedGoals);
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [db]);

  const create = useCallback(
    async (params: { title: string; durationDays: number; todayISO: string }) => {
      const goal = await createGoal(db, params);
      await loadGoals();
      return goal;
    },
    [db, loadGoals],
  );

  const fetchOne = useCallback(
    async (id: number) => {
      return getGoal(db, id);
    },
    [db],
  );

  const archive = useCallback(
    async (id: number) => {
      await archiveGoal(db, id);
      await loadGoals();
    },
    [db, loadGoals],
  );

  const restart = useCallback(
    async (id: number, todayISO: string) => {
      const goal = await restartGoal(db, id, todayISO);
      await loadGoals();
      return goal;
    },
    [db, loadGoals],
  );

  const autoStatus = useCallback(
    async (todayISO: string) => {
      await applyAutoStatus(db, todayISO);
      await loadGoals();
    },
    [db, loadGoals],
  );

  const restore = useCallback(
    async (id: number) => {
      await restoreGoal(db, id);
      await loadGoals();
    },
    [db, loadGoals],
  );

  const remove = useCallback(
    async (id: number) => {
      await deleteGoalPermanently(db, id);
      await loadGoals();
    },
    [db, loadGoals],
  );

  const rename = useCallback(
    async (id: number, title: string) => {
      await renameGoal(db, id, title);
      await loadGoals();
    },
    [db, loadGoals],
  );

  return {
    goals,
    archived,
    archivedCount: archived.length,
    loading,
    refresh: loadGoals,
    create,
    fetchOne,
    archive,
    restart,
    autoStatus,
    restore,
    remove,
    rename,
  };
}
