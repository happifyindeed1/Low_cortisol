export type ImportanceLevel = 1 | 2 | 3;

export type DeadlineStatus = 'open' | 'done';

export interface DeadlineItem {
  id: string;
  user_id: string;
  title: string;
  source: string | null;
  due_at: string;
  hours_needed: number | null;
  importance: ImportanceLevel | null;
  status: string | null;
  created_at?: string;
}

export interface DeadlineMetrics {
  rawHoursLeft: number;
  clampedHoursLeft: number;
  isOverdue: boolean;
  priorityScore: number;
  urgencyTier: 'overdue' | 'high' | 'medium' | 'low';
}

export interface CreateDeadlinePayload {
  title: string;
  source?: string | null;
  due_at: string;
  hours_needed?: number | null;
  importance?: ImportanceLevel | null;
}

export interface UpdateDeadlinePayload {
  title?: string;
  source?: string | null;
  due_at?: string;
  hours_needed?: number | null;
  importance?: ImportanceLevel | null;
  status?: DeadlineStatus;
}
