import {
  previewScheduleDefaults,
  type DueBucket,
  type LogValue,
  type TrackerColor,
  type TrackerIcon,
  type TrackerState,
} from '../shared/tracker';
import { addDays } from './streak';
import { dueDateFor } from './trackerDates';
import { assertTrackerState } from './trackerValidation';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Each backup record must be an object.');
  }
  return value as Record<string, unknown>;
}

function archivedDate(value: unknown, today: string): unknown {
  if (typeof value !== 'string') return value;
  const short = /^([A-Za-z]{3}) (\d{1,2})$/.exec(value);
  if (!short) return value;
  const month = months.indexOf(short[1]) + 1;
  const suffix = `-${String(month).padStart(2, '0')}-${short[2].padStart(2, '0')}`;
  const year = Number(today.slice(0, 4));
  return `${`${year}${suffix}` > today ? year - 1 : year}${suffix}`;
}

function validateImportedState(value: unknown, today: string): TrackerState {
  assertTrackerState(value);
  for (const habit of value.habits) {
    if (Object.keys(habit.logs).some((date) => date < habit.startDate || date > today)) {
      throw new Error(`A check-in for "${habit.title}" is outside its habit dates.`);
    }
  }
  return value;
}

export function parseTrackerBackup(text: string, today: string): TrackerState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('The backup contains invalid JSON.');
  }
  const backup = object(parsed);
  if ('version' in backup) {
    return validateImportedState(backup, today);
  }
  const { habits, tasks, archive } = backup;
  if (!Array.isArray(habits) || !Array.isArray(tasks) || !Array.isArray(archive)) {
    throw new Error('A Streakly backup needs habits, tasks and archive lists.');
  }

  const archivedHabits = [];
  const archivedTasks = [];
  const asTask = (task: Record<string, unknown>) => {
    const due = task.due;
    if (due !== 'Today' && due !== 'Tomorrow' && due !== 'This week') {
      throw new Error('A task in the backup has an invalid due option.');
    }
    return {
      id: task.originalId ?? task.id,
      title: task.title,
      dueDate: dueDateFor(today, due),
      completed:
        task.completed ??
        Boolean(
          task.archivedAt && typeof task.summary === 'string' && task.summary.startsWith('Completed'),
        ),
      ...(task.archivedAt ? { archivedAt: archivedDate(task.archivedAt, today) } : {}),
    };
  };
  const asHabit = (habit: Record<string, unknown>) => {
    const rawLogs = (habit.logs as Record<string, LogValue> | undefined) ?? {};
    let logs = rawLogs;
    const archived = typeof habit.archivedAt === 'string' ? archivedDate(habit.archivedAt, today) : undefined;
    if (
      Object.keys(rawLogs).length === 0 &&
      typeof habit.startDate === 'string' &&
      typeof habit.summary === 'string' &&
      typeof archived === 'string'
    ) {
      const match = /^(\d+)\b/.exec(habit.summary.trim());
      const count = match ? Number(match[1]) : 0;
      const cap = archived <= today ? archived : today;
      if (count > 0 && habit.startDate <= cap) {
        const generated: Record<string, LogValue> = {};
        for (let i = 0; i < count; i++) {
          const day = addDays(habit.startDate, i);
          if (day > cap) break;
          generated[day] = 'done';
        }
        logs = generated;
      }
    }
    return {
      id: habit.originalId ?? habit.id,
      title: habit.title,
      kind: habit.itemType ?? habit.kind,
      startDate: habit.startDate,
      targetDays: habit.targetDays ?? null,
      color: habit.color,
      icon: habit.icon,
      logs,
      ...(archived ? { archivedAt: archived } : {}),
    };
  };

  for (const value of archive) {
    const item = object(value);
    if (typeof item.archivedAt !== 'string' || item.archivedAt.length === 0) {
      throw new Error('An archived record is missing its archive date.');
    }
    if (item.itemType === 'task') archivedTasks.push(asTask(item));
    else if (item.itemType === 'habit' || item.itemType === 'goal') archivedHabits.push(asHabit(item));
    else throw new Error('The backup contains an unknown archive record type.');
  }

  const settings = object(backup.notifications ?? {});
  const result: unknown = {
    version: 2,
    habits: [...habits.map((entry) => asHabit(object(entry))), ...archivedHabits],
    tasks: [...tasks.map((entry) => asTask(object(entry))), ...archivedTasks],
    notificationInbox: backup.notificationInbox ?? [],
    notifications: {
      enabled: settings.enabled ?? true,
      milestoneEnabled: settings.milestoneEnabled ?? true,
      exampleDismissed: backup.notificationExampleDismissed ?? false,
    },
    previewSchedules: {
      morning: {
        enabled: settings.morningEnabled ?? true,
        time: settings.morningTime ?? previewScheduleDefaults.morning.time,
      },
      evening: {
        enabled: settings.eveningEnabled ?? true,
        time: settings.eveningTime ?? previewScheduleDefaults.evening.time,
      },
      risk: {
        enabled: settings.streakRiskEnabled ?? true,
        time: settings.streakRiskTime ?? previewScheduleDefaults.risk.time,
      },
    },
  };
  return validateImportedState(result, today);
}

const activeDemo: [string, string, number, number | null, TrackerColor, TrackerIcon, number[]][] = [
  ['winter', 'Winter Arc', 62, 87, 'amber', 'target', [1, 2, 3]],
  [
    'wake',
    'Wake up 05:30',
    36,
    null,
    'amber',
    'sun',
    [1, 2, 3, 6, 7, 8, 10, 11, 13, 15, 16, 18, 20, 21],
  ],
  [
    'read',
    'Read 10 pages',
    48,
    null,
    'emerald',
    'book',
    Array.from({ length: 19 }, (_, index) => index),
  ],
  [
    'push',
    'Push-ups 20x',
    35,
    null,
    'coral',
    'dumbbell',
    [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 13, 14, 16, 17, 19, 21],
  ],
  [
    'drink',
    'Drink 8 glasses',
    40,
    null,
    'sky',
    'droplet',
    [...Array.from({ length: 15 }, (_, index) => index), 16, 17, 19, 20, 22],
  ],
  ['social', 'No morning socials', 27, null, 'rose', 'shield', [1, 2, 3, 4, 7, 8, 10, 11, 14, 15, 18]],
  ['journal', 'Evening journal', 25, null, 'teal', 'pen', [1, 2, 3, 4, 5, 6, 9, 10, 12, 14, 17, 19, 20]],
];

const archivedDemo: [string, number, number, number | null, TrackerColor, TrackerIcon, number][] = [
  ['Autumn 30-Day Arc', 36, 7, 30, 'amber', 'target', 30],
  ['Sugar-Free October', 67, 37, 31, 'emerald', 'shield', 31],
  ['10K Steps Daily', 58, 12, null, 'sky', 'sun', 42],
  ['Cold Shower Challenge', 36, 23, 14, 'teal', 'droplet', 14],
  ['Meditate 10 mins', 63, 27, null, 'emerald', 'sun', 28],
  ['No Caffeine After 2PM', 56, 32, null, 'coral', 'shield', 19],
  ['Screen-Free Sundays', 111, 50, null, 'rose', 'shield', 8],
  ['September Deep Work', 88, 68, 21, 'sky', 'pen', 21],
  ['Morning Run 5K', 111, 86, null, 'coral', 'dumbbell', 15],
  ['Read Atomic Habits', 118, 100, 18, 'emerald', 'book', 18],
];

const demoTasks: [string, DueBucket, boolean, number?][] = [
  ['Finalize workout split for week', 'Today', false],
  ['Review weekly project priorities', 'Today', false],
  ['Morning mobility warm-up', 'Today', true],
  ['Pick up groceries & electrolytes', 'Tomorrow', false],
  ['Declutter desk and cables', 'This week', false],
  ['Back up November reading notes', 'This week', true],
  ['Organize design tokens spec', 'This week', true, 40],
  ['Clean camera roll duplicates', 'This week', true, 46],
  ['Renew annual gym pass', 'Today', true, 79],
];

export function createDemoTracker(today: string): TrackerState {
  const logs = (offsets: number[]): Record<string, LogValue> =>
    Object.fromEntries(offsets.map((offset) => [addDays(today, -offset), 'done']));
  return {
    version: 2,
    habits: [
      ...activeDemo.map(([id, title, age, targetDays, color, icon, offsets]) => ({
        id: `demo-${id}`,
        title,
        kind: targetDays ? ('goal' as const) : ('habit' as const),
        startDate: addDays(today, -age),
        targetDays,
        color,
        icon,
        logs: logs(offsets),
      })),
      ...archivedDemo.map(([title, age, archived, targetDays, color, icon, total], index) => ({
        id: `demo-archived-${index}`,
        title,
        kind: targetDays ? ('goal' as const) : ('habit' as const),
        startDate: addDays(today, -age),
        targetDays,
        color,
        icon,
        logs: logs(Array.from({ length: total }, (_, day) => age - day)),
        archivedAt: addDays(today, -archived),
      })),
    ],
    tasks: demoTasks.map(([title, due, completed, archived], index) => ({
      id: `demo-task-${index}`,
      title,
      completed,
      dueDate: archived === undefined ? dueDateFor(today, due) : addDays(today, -archived),
      ...(archived === undefined ? {} : { archivedAt: addDays(today, -archived) }),
    })),
    notifications: { enabled: true, milestoneEnabled: true },
    notificationInbox: [],
  };
}
