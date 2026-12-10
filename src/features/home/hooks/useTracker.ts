import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { previewScheduleDefaults } from '../../../shared/tracker';
import type {
  HabitDraft,
  PreviewSchedule,
  PreviewScheduleKey,
  LogValue,
  TaskDraft,
  TrackerApi,
  TrackerHabit,
  TrackerItemType,
  TrackerState,
} from '../../../shared/tracker';
import { dueDateFor, isISODate } from '../../../lib/trackerDates';
import { moveTo as moveToOrder, reorder } from '../../../lib/trackerOrder';
import { assertTrackerState } from '../../../lib/trackerValidation';
import { createSerialQueue } from './serialQueue';
import { updateTrackerState } from '../db';
import { reconcileGoalNotification } from '../../../lib/trackerNotifications';
import { restartTrackerGoal } from '../../../lib/trackerGoals';

const empty: TrackerState = {
  version: 2,
  habits: [],
  tasks: [],
  notificationInbox: [],
  notifications: { enabled: true, milestoneEnabled: true },
};

function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function createHabitId() {
  return `h-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function validateHabit(draft: HabitDraft): void {
  if (
    !draft ||
    typeof draft.title !== 'string' ||
    !draft.title.trim() ||
    !['habit', 'goal'].includes(draft.kind) ||
    !['amber', 'emerald', 'coral', 'sky', 'rose', 'teal'].includes(draft.color) ||
    !['target', 'sun', 'book', 'dumbbell', 'droplet', 'shield', 'pen'].includes(draft.icon) ||
    (draft.kind === 'goal' &&
      !(Number.isInteger(draft.targetDays) && draft.targetDays! >= 1 && draft.targetDays! <= 365)) ||
    (draft.kind === 'habit' && draft.targetDays !== null)
  )
    throw new Error('Invalid habit');
}

function validateTask(draft: TaskDraft): void {
  if (
    !draft ||
    typeof draft.title !== 'string' ||
    !draft.title.trim() ||
    (draft.due !== undefined && !['Today', 'Tomorrow', 'This week'].includes(draft.due))
  )
    throw new Error('Invalid task');
}

function validateLogDate(date: string, startDate: string, today: string): void {
  if (!isISODate(date) || date < startDate || date > today)
    throw new Error('Log date is outside the habit dates');
}

async function readState(db: SQLiteDatabase): Promise<TrackerState> {
  const row = await db.getFirstAsync<{ payload: string }>(
    'SELECT payload FROM tracker_state WHERE id = 1',
  );
  if (!row) throw new Error('Tracker data is not initialized');
  const parsed: unknown = JSON.parse(row.payload);
  assertTrackerState(parsed);
  return parsed;
}

export function useTracker(): TrackerApi {
  const db = useSQLiteContext();
  const [state, setState] = useState(empty);
  const [today, setToday] = useState(() => localDate());
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);
  const hydrated = useRef(false);
  const [queue] = useState(createSerialQueue);

  const publish = useCallback((next: TrackerState) => {
    if (mounted.current) setState(next);
  }, []);

  const enqueue = useCallback(
    <T>(work: () => Promise<T>): Promise<T> => {
      return queue.run(async () => {
        if (mounted.current) {
          setPending(true);
          setError(null);
        }
        try {
          return await work();
        } catch (cause) {
          if (mounted.current) setError(cause instanceof Error ? cause.message : 'Storage error');
          throw cause;
        } finally {
          if (mounted.current) setPending(false);
        }
      });
    },
    [queue],
  );

  const refresh = useCallback(
    () =>
      enqueue(async () => {
        const parsed = await readState(db);
        hydrated.current = true;
        publish(parsed);
      }),
    [db, enqueue, publish],
  );

  useEffect(() => {
    mounted.current = true;
    refresh()
      .catch(() => undefined)
      .finally(() => {
        if (mounted.current) setLoading(false);
      });
    const timer = setInterval(() => {
      const next = localDate();
      if (next !== today) {
        setToday(next);
        refresh().catch(() => undefined);
      }
    }, 30_000);
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') {
        setToday(localDate());
        refresh().catch(() => undefined);
      }
    });
    return () => {
      mounted.current = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [refresh, today]);

  const commit = useCallback(
    (change: (current: TrackerState) => TrackerState) =>
      enqueue(async () => {
        if (!hydrated.current) throw new Error('Tracker data has not loaded');
        const next = await updateTrackerState(db, change);
        publish(next);
      }),
    [db, enqueue, publish],
  );

  const saveHabit = useCallback(
    (draft: HabitDraft, id?: string) => {
      return commit((current) => {
        validateHabit(draft);
        const existing = id ? current.habits.find((habit) => habit.id === id) : undefined;
        if (id && !existing) throw new Error('Habit not found');
        if (existing?.archivedAt) throw new Error('Restore this habit before editing it');
        const habit: TrackerHabit = existing
          ? { ...existing, ...draft, title: draft.title.trim() }
          : {
              id: createHabitId(),
              ...draft,
              title: draft.title.trim(),
              startDate: localDate(),
              logs: {},
            };
        const inbox = existing
          ? reconcileGoalNotification(current.notificationInbox, existing, habit, current.notifications)
          : current.notificationInbox;
        return {
          ...current,
          notificationInbox: inbox,
          habits: existing
            ? current.habits.map((item) => (item.id === id ? habit : item))
            : [habit, ...current.habits],
        };
      });
    },
    [commit],
  );

  const restartGoal = useCallback(
    async (id: string) => {
      const nextId = createHabitId();
      await commit((current) => restartTrackerGoal(current, id, nextId, localDate()));
      return nextId;
    },
    [commit],
  );

  const toggleLog = useCallback(
    (id: string, date: string, value: LogValue) =>
      commit((current) => {
        if (!['done', 'slip'].includes(value)) throw new Error('Invalid log');
        const habit = current.habits.find((item) => item.id === id);
        if (!habit) throw new Error('Habit not found');
        if (habit.archivedAt) throw new Error('Restore this habit before editing it');
        validateLogDate(date, habit.startDate, localDate());
        const logs = { ...habit.logs };
        if (logs[date] === value) delete logs[date];
        else logs[date] = value;
        const updated = { ...habit, logs };
        return {
          ...current,
          notificationInbox: reconcileGoalNotification(
            current.notificationInbox,
            habit,
            updated,
            current.notifications,
          ),
          habits: current.habits.map((item) => (item.id === id ? updated : item)),
        };
      }),
    [commit],
  );

  const saveTask = useCallback(
    (draft: TaskDraft, id?: string) => {
      return commit((current) => {
        validateTask(draft);
        const existing = id ? current.tasks.find((task) => task.id === id) : undefined;
        if (id && !existing) throw new Error('Task not found');
        if (existing?.archivedAt) throw new Error('Restore this task before editing it');
        const task = {
          ...(existing ?? {
            id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            completed: false,
          }),
          title: draft.title.trim(),
          dueDate: draft.due ? dueDateFor(localDate(), draft.due) : (existing?.dueDate ?? localDate()),
        };
        return {
          ...current,
          tasks: existing
            ? current.tasks.map((item) => (item.id === id ? task : item))
            : [task, ...current.tasks],
        };
      });
    },
    [commit],
  );

  const toggleTask = useCallback(
    (id: string) =>
      commit((current) => {
        const existing = current.tasks.find((task) => task.id === id);
        if (!existing) throw new Error('Task not found');
        if (existing.archivedAt) throw new Error('Restore this task before editing it');
        return {
          ...current,
          tasks: current.tasks.map((task) =>
            task.id === id ? { ...task, completed: !task.completed } : task,
          ),
        };
      }),
    [commit],
  );

  const archive = useCallback(
    (type: TrackerItemType, id: string) =>
      commit((current) => {
        const archivedAt = localDate();
        if (type === 'task') {
          const task = current.tasks.find((item) => item.id === id);
          if (!task) throw new Error('Task not found');
          if (task.archivedAt) throw new Error('Task is already archived');
          return {
            ...current,
            tasks: current.tasks.map((task) => (task.id === id ? { ...task, archivedAt } : task)),
          };
        }
        const habit = current.habits.find((item) => item.id === id);
        if (!habit) throw new Error('Habit not found');
        if (habit.archivedAt) throw new Error('Habit is already archived');
        return {
          ...current,
          habits: current.habits.map((habit) => (habit.id === id ? { ...habit, archivedAt } : habit)),
        };
      }),
    [commit],
  );

  const restore = useCallback(
    (type: TrackerItemType, id: string) =>
      commit((current) =>
        type === 'task'
          ? {
              ...current,
              tasks: current.tasks.map((task) => {
                if (task.id !== id) return task;
                const { archivedAt: _archivedAt, ...rest } = task;
                return rest;
              }),
            }
          : {
              ...current,
              habits: current.habits.map((habit) => {
                if (habit.id !== id) return habit;
                const { archivedAt: _archivedAt, ...rest } = habit;
                return rest;
              }),
            },
      ),
    [commit],
  );

  const remove = useCallback(
    (type: TrackerItemType, id: string) =>
      commit((current) =>
        type === 'task'
          ? { ...current, tasks: current.tasks.filter((task) => task.id !== id) }
          : {
              ...current,
              habits: current.habits.filter((habit) => habit.id !== id),
              notificationInbox: current.notificationInbox.filter((item) => item.goalId !== id),
            },
      ),
    [commit],
  );

  const move = useCallback(
    (type: 'habit' | 'task', id: string, direction: -1 | 1, visibleIds?: string[]) =>
      commit((current) => {
        return type === 'task'
          ? { ...current, tasks: reorder(current.tasks, id, direction, visibleIds) }
          : { ...current, habits: reorder(current.habits, id, direction, visibleIds) };
      }),
    [commit],
  );

  const moveTo = useCallback(
    (type: 'habit' | 'task', id: string, targetId: string, visibleIds?: string[]) =>
      commit((current) => type === 'task'
        ? { ...current, tasks: moveToOrder(current.tasks, id, targetId, visibleIds) }
        : { ...current, habits: moveToOrder(current.habits, id, targetId, visibleIds) }),
    [commit],
  );

  const setPreference = useCallback(
    (key: keyof TrackerState['notifications'], value: boolean) =>
      commit((current) => ({ ...current, notifications: { ...current.notifications, [key]: value } })),
    [commit],
  );
  const setHideCompletedTodayTasks = useCallback(
    (value: boolean) => commit((current) => ({ ...current, hideCompletedTodayTasks: value })),
    [commit],
  );
  const setPreviewSchedule = useCallback(
    (key: PreviewScheduleKey, changes: Partial<PreviewSchedule>) =>
      commit((current) => {
        const schedules = current.previewSchedules ?? previewScheduleDefaults;
        return {
          ...current,
          previewSchedules: { ...schedules, [key]: { ...schedules[key], ...changes } },
        };
      }),
    [commit],
  );
  const readNotifications = useCallback(
    (goalId?: string) =>
      commit((current) => ({
        ...current,
        notificationInbox: current.notificationInbox.map((item) =>
          goalId === undefined || item.goalId === goalId ? { ...item, unread: false } : item,
        ),
      })),
    [commit],
  );
  const dismissNotification = useCallback(
    (goalId: string) =>
      commit((current) => ({
        ...current,
        notificationInbox: current.notificationInbox.filter((item) => item.goalId !== goalId),
      })),
    [commit],
  );
  const replace = useCallback((next: TrackerState) => commit(() => next), [commit]);

  return {
    state,
    today,
    loading,
    pending,
    error,
    refresh,
    saveHabit,
    restartGoal,
    toggleLog,
    saveTask,
    toggleTask,
    archive,
    restore,
    remove,
    move,
    moveTo,
    setPreference,
    setHideCompletedTodayTasks,
    setPreviewSchedule,
    readNotifications,
    dismissNotification,
    replace,
  };
}
