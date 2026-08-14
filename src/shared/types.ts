export type GoalStatus = 'active' | 'done' | 'archived';

export interface Goal {
  id: number;
  title: string;
  started_at: string;
  duration_days: number;
  restarted_count: number;
  replaces_goal_id: number | null;
  status: GoalStatus;
  archived_at: string | null;
  created_at: string;
}

export interface Checkin {
  id: number;
  goal_id: number;
  date: string;
  created_at: string;
}
