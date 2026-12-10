export type TrackerTab = 'today' | 'habits' | 'tasks' | 'insights';

export type TrackerKind = 'habit' | 'goal';
export type TrackerColor = 'amber' | 'emerald' | 'coral' | 'sky' | 'rose' | 'teal';
export type TrackerIcon = 'target' | 'sun' | 'book' | 'dumbbell' | 'droplet' | 'shield' | 'pen';
export type LogValue = 'done' | 'slip';
export type DueBucket = 'Today' | 'Tomorrow' | 'This week';

export interface TrackerHabit {
  id: string;
  title: string;
  kind: TrackerKind;
  startDate: string;
  targetDays: number | null;
  color: TrackerColor;
  icon: TrackerIcon;
  logs: Record<string, LogValue>;
  replacesGoalId?: string;
  archivedAt?: string;
}

export interface TrackerTask {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
  archivedAt?: string;
}

export interface TrackerNotification {
  goalId: string;
  habitTitle: string;
  unread: boolean;
}

export type PreviewScheduleKey = 'risk' | 'evening' | 'morning';

export interface PreviewSchedule {
  enabled: boolean;
  time: string;
}

export const previewScheduleDefaults: Record<PreviewScheduleKey, PreviewSchedule> = {
  risk: { enabled: true, time: '22:30' },
  evening: { enabled: true, time: '21:00' },
  morning: { enabled: true, time: '08:00' },
};

export interface TrackerPreferences {
  enabled: boolean;
  milestoneEnabled: boolean;
  exampleDismissed?: boolean;
}

export interface TrackerState {
  version: 2;
  habits: TrackerHabit[];
  tasks: TrackerTask[];
  notificationInbox: TrackerNotification[];
  notifications: TrackerPreferences;
  hideCompletedTodayTasks?: boolean;
  previewSchedules?: Record<PreviewScheduleKey, PreviewSchedule>;
}

export type HabitDraft = Pick<TrackerHabit, 'title' | 'kind' | 'color' | 'icon' | 'targetDays'>;
export type TaskDraft = Pick<TrackerTask, 'title'> & { due?: DueBucket };
export type TrackerItemType = 'habit' | 'goal' | 'task';

export interface TrackerApi {
  state: TrackerState;
  today: string;
  loading: boolean;
  pending: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  saveHabit: (draft: HabitDraft, id?: string) => Promise<void>;
  restartGoal: (id: string) => Promise<string>;
  toggleLog: (id: string, date: string, value: LogValue) => Promise<void>;
  saveTask: (draft: TaskDraft, id?: string) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  archive: (type: TrackerItemType, id: string) => Promise<void>;
  restore: (type: TrackerItemType, id: string) => Promise<void>;
  remove: (type: TrackerItemType, id: string) => Promise<void>;
  move: (type: 'habit' | 'task', id: string, direction: -1 | 1, visibleIds?: string[]) => Promise<void>;
  moveTo: (type: 'habit' | 'task', id: string, targetId: string, visibleIds?: string[]) => Promise<void>;
  setPreference: (key: keyof TrackerPreferences, value: boolean) => Promise<void>;
  setHideCompletedTodayTasks: (value: boolean) => Promise<void>;
  setPreviewSchedule: (key: PreviewScheduleKey, changes: Partial<PreviewSchedule>) => Promise<void>;
  readNotifications: (goalId?: string) => Promise<void>;
  dismissNotification: (goalId: string) => Promise<void>;
  replace: (state: TrackerState) => Promise<void>;
}
