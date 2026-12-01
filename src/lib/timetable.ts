import { supabase } from './supabase';
import { DAY_SHORT_LABELS } from './dateUtils';
import type {
  ClassItem,
  ClassLogItem,
  DayOfWeek,
  NewClassInput,
  NewDeadlineInput,
  UpsertClassLogInput,
} from '../types/timetable';

function isMissingRoomColumnError(error: {
  code?: string;
  message?: string;
  details?: string;
}): boolean {
  const text = `${error.message ?? ''} ${error.details ?? ''}`.toLowerCase();
  return (
    (error.code === 'PGRST204' || error.code === '42703' || text.includes('column')) &&
    text.includes('room')
  );
}

export async function fetchAllClasses(
  userId: string
): Promise<{ data: ClassItem[]; error: string | null }> {
  if (!supabase) {
    return { data: [], error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('classes')
    .select('*')
    .eq('user_id', userId)
    .order('start_time', { ascending: true });

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data ?? []) as ClassItem[], error: null };
}

export async function fetchClassesForDay(
  userId: string,
  day: DayOfWeek
): Promise<{ data: ClassItem[]; error: string | null }> {
  if (!supabase) {
    return { data: [], error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('classes')
    .select('*')
    .eq('user_id', userId)
    .in('day_of_week', [day, DAY_SHORT_LABELS[day]])
    .order('start_time', { ascending: true });

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data ?? []) as ClassItem[], error: null };
}

export async function createClass(
  userId: string,
  input: NewClassInput
): Promise<{ data: ClassItem | null; error: string | null; warning: string | null }> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.', warning: null };
  }

  const trimmedName = input.name.trim();
  const trimmedRoom = input.room?.trim() ?? '';

  const basePayload = {
    user_id: userId,
    name: trimmedName,
    day_of_week: input.day_of_week,
    start_time: input.start_time,
    end_time: input.end_time,
    schedule_type: 'regular',
  };

  if (trimmedRoom) {
    const withRoom = await supabase
      .from('classes')
      .insert({ ...basePayload, room: trimmedRoom })
      .select('*')
      .single();

    if (!withRoom.error) {
      return {
        data: withRoom.data as ClassItem,
        error: null,
        warning: null,
      };
    }

    if (!isMissingRoomColumnError(withRoom.error)) {
      return {
        data: null,
        error: withRoom.error.message,
        warning: null,
      };
    }

    const fallback = await supabase
      .from('classes')
      .insert(basePayload)
      .select('*')
      .single();

    if (fallback.error) {
      return {
        data: null,
        error: fallback.error.message,
        warning: null,
      };
    }

    return {
      data: fallback.data as ClassItem,
      error: null,
      warning:
        'Class saved, but room was not stored because the `classes.room` column is missing. Run `alter table classes add column if not exists room text;` in Supabase to persist rooms.',
    };
  }

  const { data, error } = await supabase
    .from('classes')
    .insert(basePayload)
    .select('*')
    .single();

  if (error) {
    return { data: null, error: error.message, warning: null };
  }

  return { data: data as ClassItem, error: null, warning: null };
}

export async function deleteClass(
  userId: string,
  classId: string
): Promise<{ error: string | null }> {
  if (!supabase) {
    return { error: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('classes')
    .delete()
    .eq('id', classId)
    .eq('user_id', userId);

  return { error: error ? error.message : null };
}

export async function fetchClassLogsForDate(
  userId: string,
  logDate: string
): Promise<{ data: ClassLogItem[]; error: string | null }> {
  if (!supabase) {
    return { data: [], error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('class_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', logDate);

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data ?? []) as ClassLogItem[], error: null };
}

function deriveTopicFromContent(content: string): string {
  const firstLine =
    content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0) ?? content.trim();

  return firstLine.slice(0, 120);
}

export async function saveClassLog(
  userId: string,
  params: {
    classId: string;
    logDate: string;
    content: string;
    existingLogId?: string;
  }
): Promise<{ data: ClassLogItem | null; error: string | null }> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const trimmedContent = params.content.trim();
  if (!trimmedContent) {
    return { data: null, error: 'Please write a short note before saving.' };
  }

  const topic = deriveTopicFromContent(trimmedContent);

  let targetId = params.existingLogId;

  if (!targetId) {
    const existing = await supabase
      .from('class_logs')
      .select('id')
      .eq('user_id', userId)
      .eq('class_id', params.classId)
      .eq('log_date', params.logDate)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing.error) {
      return { data: null, error: existing.error.message };
    }
    targetId = existing.data?.id;
  }

  if (targetId) {
    const { data, error } = await supabase
      .from('class_logs')
      .update({
        topic,
        notes: trimmedContent,
      })
      .eq('id', targetId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: data as ClassLogItem, error: null };
  }

  const { data, error } = await supabase
    .from('class_logs')
    .insert({
      user_id: userId,
      class_id: params.classId,
      log_date: params.logDate,
      topic,
      notes: trimmedContent,
    })
    .select('*')
    .single();

  if (error) {
    return { data: null, error: error.message };
  }

  return { data: data as ClassLogItem, error: null };
}

export async function fetchAllClassLogs(
  userId: string
): Promise<{ data: ClassLogItem[]; error: string | null }> {
  if (!supabase) {
    return { data: [], error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('class_logs')
    .select('id, user_id, class_id, log_date, topic, notes, created_at')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data ?? []) as ClassLogItem[], error: null };
}

export async function upsertClassLog(
  userId: string,
  input: UpsertClassLogInput
): Promise<{ data: ClassLogItem | null; error: string | null; wasUpdate: boolean }> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.', wasUpdate: false };
  }

  const trimmedTopic = input.topic.trim();
  if (!trimmedTopic) {
    return {
      data: null,
      error: 'Please enter the topic covered.',
      wasUpdate: false,
    };
  }

  const trimmedDate = input.log_date.trim();
  if (!trimmedDate) {
    return {
      data: null,
      error: 'Please choose a log date.',
      wasUpdate: false,
    };
  }

  const trimmedNotes = input.notes?.trim() ? input.notes.trim() : null;

  const existingForDate = await supabase
    .from('class_logs')
    .select('id')
    .eq('user_id', userId)
    .eq('class_id', input.class_id)
    .eq('log_date', trimmedDate)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingForDate.error) {
    return {
      data: null,
      error: existingForDate.error.message,
      wasUpdate: false,
    };
  }

  const targetId = existingForDate.data?.id ?? input.existingLogId;

  if (targetId) {
    const { data, error } = await supabase
      .from('class_logs')
      .update({
        log_date: trimmedDate,
        topic: trimmedTopic,
        notes: trimmedNotes,
      })
      .eq('id', targetId)
      .eq('user_id', userId)
      .select('id, user_id, class_id, log_date, topic, notes, created_at')
      .single();

    if (error) {
      return { data: null, error: error.message, wasUpdate: true };
    }

    return { data: data as ClassLogItem, error: null, wasUpdate: true };
  }

  const { data, error } = await supabase
    .from('class_logs')
    .insert({
      user_id: userId,
      class_id: input.class_id,
      log_date: trimmedDate,
      topic: trimmedTopic,
      notes: trimmedNotes,
    })
    .select('id, user_id, class_id, log_date, topic, notes, created_at')
      .single();

  if (error) {
    return { data: null, error: error.message, wasUpdate: false };
  }

  return { data: data as ClassLogItem, error: null, wasUpdate: false };
}

export async function deleteClassLog(
  userId: string,
  logId: string
): Promise<{ error: string | null }> {
  if (!supabase) {
    return { error: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('class_logs')
    .delete()
    .eq('id', logId)
    .eq('user_id', userId);

  return { error: error ? error.message : null };
}

export async function createQuickDeadline(
  userId: string,
  input: NewDeadlineInput
): Promise<{ error: string | null }> {
  if (!supabase) {
    return { error: 'Supabase is not configured.' };
  }

  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    return { error: 'Please enter a title for the deadline.' };
  }

  const { error } = await supabase.from('deadlines').insert({
    user_id: userId,
    title: trimmedTitle,
    source: input.source,
    due_at: input.due_at,
    effort_level: null,
    priority_score: null,
    status: 'open',
  });

  return { error: error ? error.message : null };
}
