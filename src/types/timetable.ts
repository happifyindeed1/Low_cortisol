export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export interface ClassItem {
  id: string;
  user_id: string;
  name: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  schedule_type?: string | null;
  room?: string | null;
}

export interface ClassLogItem {
  id: string;
  user_id: string;
  class_id: string;
  log_date: string;
  topic: string;
  notes: string | null;
  created_at?: string;
}

export interface UpsertClassLogInput {
  class_id: string;
  log_date: string;
  topic: string;
  notes: string | null;
  existingLogId?: string;
}

export interface NewClassInput {
  name: string;
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
  room?: string;
}

export interface NewDeadlineInput {
  title: string;
  source: string;
  due_at: string;
}
