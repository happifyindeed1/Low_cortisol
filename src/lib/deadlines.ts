import { formatHoursChip } from './dateUtils';
import { supabase } from './supabase';
import type {
  CreateDeadlinePayload,
  DeadlineItem,
  DeadlineMetrics,
  ImportanceLevel,
  UpdateDeadlinePayload,
} from '../types/deadlines';

export const DEADLINES_MIGRATION_SQL = `alter table public.deadlines
  add column if not exists hours_needed numeric check (hours_needed is null or hours_needed > 0),
  add column if not exists importance int check (importance is null or importance between 1 and 3);`;

function isMissingDeadlinesColumnsError(error: {
  code?: string;
  message?: string;
  details?: string;
}): boolean {
  const text = `${error.message ?? ''} ${error.details ?? ''}`.toLowerCase();
  const mentionsColumn =
    text.includes('hours_needed') || text.includes('importance');
  return (
    mentionsColumn &&
    (error.code === 'PGRST204' ||
      error.code === '42703' ||
      text.includes('column') ||
      text.includes('schema cache'))
  );
}

function formatDeadlineError(error: {
  code?: string;
  message?: string;
  details?: string;
}): string {
  if (isMissingDeadlinesColumnsError(error)) {
    return 'Missing `hours_needed` or `importance` columns on `public.deadlines`. Run the ALTER TABLE SQL migration in Supabase SQL Editor first.';
  }
  return error.message ?? 'Unexpected error while accessing deadlines.';
}

function parseImportance(value: unknown): ImportanceLevel | null {
  if (value === null || value === undefined) return null;
  const num = Number(value);
  if (num === 1 || num === 2 || num === 3) return num;
  return null;
}

function parseHoursNeeded(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return num;
}

export function normalizeDeadlineRow(raw: Record<string, unknown>): DeadlineItem {
  return {
    id: String(raw.id),
    user_id: String(raw.user_id),
    title: String(raw.title ?? ''),
    source: raw.source != null && String(raw.source).trim() !== '' ? String(raw.source) : null,
    due_at: String(raw.due_at),
    hours_needed: parseHoursNeeded(raw.hours_needed),
    importance: parseImportance(raw.importance),
    status: raw.status != null ? String(raw.status) : 'open',
    created_at: raw.created_at != null ? String(raw.created_at) : undefined,
  };
}

export function isDeadlineCompleted(item: DeadlineItem): boolean {
  return item.status === 'done';
}

export function isDeadlineMissingInfo(item: DeadlineItem): boolean {
  if (isDeadlineCompleted(item)) return false;
  return (
    item.hours_needed == null ||
    item.hours_needed <= 0 ||
    item.importance == null
  );
}

export function computeDeadlineMetrics(
  item: DeadlineItem,
  nowMs: number
): DeadlineMetrics {
  const dueMs = new Date(item.due_at).getTime();
  const rawHoursLeft = Number.isFinite(dueMs)
    ? (dueMs - nowMs) / 3_600_000
    : 0;
  const isOverdue = rawHoursLeft <= 0;
  const clampedHoursLeft = Math.max(rawHoursLeft, 0.25);
  const hoursNeeded = item.hours_needed ?? 0;
  const importance = item.importance ?? 1;
  const priorityScore = (hoursNeeded / clampedHoursLeft) * importance;

  let urgencyTier: DeadlineMetrics['urgencyTier'] = 'low';
  if (isOverdue) {
    urgencyTier = 'overdue';
  } else if (priorityScore >= 0.5) {
    urgencyTier = 'high';
  } else if (priorityScore >= 0.15) {
    urgencyTier = 'medium';
  }

  return {
    rawHoursLeft,
    clampedHoursLeft,
    isOverdue,
    priorityScore,
    urgencyTier,
  };
}

export function sortRankedDeadlines(
  items: Array<{ item: DeadlineItem; metrics: DeadlineMetrics }>
): Array<{ item: DeadlineItem; metrics: DeadlineMetrics }> {
  return [...items].sort((a, b) => {
    if (a.metrics.isOverdue !== b.metrics.isOverdue) {
      return a.metrics.isOverdue ? -1 : 1;
    }
    if (b.metrics.priorityScore !== a.metrics.priorityScore) {
      return b.metrics.priorityScore - a.metrics.priorityScore;
    }
    return new Date(a.item.due_at).getTime() - new Date(b.item.due_at).getTime();
  });
}

export async function fetchDeadlines(
  userId: string
): Promise<{ data: DeadlineItem[]; error: string | null }> {
  if (!supabase) {
    return { data: [], error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('deadlines')
    .select('*')
    .eq('user_id', userId)
    .order('due_at', { ascending: true });

  if (error) {
    return { data: [], error: formatDeadlineError(error) };
  }

  const normalized = (data ?? []).map((row) =>
    normalizeDeadlineRow(row as Record<string, unknown>)
  );
  return { data: normalized, error: null };
}

export async function createDeadline(
  userId: string,
  payload: CreateDeadlinePayload
): Promise<{ data: DeadlineItem | null; error: string | null }> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const trimmedTitle = payload.title.trim();
  if (!trimmedTitle) {
    return { data: null, error: 'Please enter a deadline title.' };
  }

  const trimmedSource = payload.source?.trim() || null;

  const { data, error } = await supabase
    .from('deadlines')
    .insert({
      user_id: userId,
      title: trimmedTitle,
      source: trimmedSource,
      due_at: payload.due_at,
      hours_needed: payload.hours_needed ?? null,
      importance: payload.importance ?? null,
      effort_level: null,
      priority_score: null,
      status: 'open',
    })
    .select('*')
    .single();

  if (error) {
    return { data: null, error: formatDeadlineError(error) };
  }

  return {
    data: normalizeDeadlineRow(data as Record<string, unknown>),
    error: null,
  };
}

export async function updateDeadline(
  userId: string,
  deadlineId: string,
  patch: UpdateDeadlinePayload
): Promise<{ data: DeadlineItem | null; error: string | null }> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const cleanPatch: Record<string, unknown> = {};
  if (patch.title !== undefined) cleanPatch.title = patch.title.trim();
  if (patch.source !== undefined) cleanPatch.source = patch.source?.trim() || null;
  if (patch.due_at !== undefined) cleanPatch.due_at = patch.due_at;
  if (patch.hours_needed !== undefined) cleanPatch.hours_needed = patch.hours_needed;
  if (patch.importance !== undefined) cleanPatch.importance = patch.importance;
  if (patch.status !== undefined) cleanPatch.status = patch.status;

  const { data, error } = await supabase
    .from('deadlines')
    .update(cleanPatch)
    .eq('id', deadlineId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) {
    return { data: null, error: formatDeadlineError(error) };
  }

  return {
    data: normalizeDeadlineRow(data as Record<string, unknown>),
    error: null,
  };
}

export async function deleteDeadline(
  userId: string,
  deadlineId: string
): Promise<{ error: string | null }> {
  if (!supabase) {
    return { error: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('deadlines')
    .delete()
    .eq('id', deadlineId)
    .eq('user_id', userId);

  return { error: error ? formatDeadlineError(error) : null };
}

const IMPORTANCE_SUMMARY_LABELS: Record<ImportanceLevel, string> = {
  1: 'Low priority',
  2: 'Medium priority',
  3: 'High priority',
};

export function buildManualDeadlineSummary(
  hoursNeeded: number | null,
  importance: ImportanceLevel | null
): string {
  const hasHours = hoursNeeded != null && hoursNeeded > 0;
  const hasImportance = importance != null;

  if (!hasHours && !hasImportance) {
    return 'Added manually in Low Cortisol';
  }

  const parts = ['Manual deadline'];
  if (hasHours) {
    parts.push(`${formatHoursChip(hoursNeeded)} needed`);
  }
  if (hasImportance) {
    parts.push(IMPORTANCE_SUMMARY_LABELS[importance]);
  }
  return parts.join(' • ');
}

export async function syncDeadlineToCalendar(params: {
  title: string;
  summary: string;
  event_date: string;
}): Promise<{ ok: boolean; error: string | null }> {
  try {
    const response = await fetch('/api/approve', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: params.title,
        summary: params.summary,
        event_date: params.event_date,
        source_url: '',
      }),
    });

    const rawText = await response.text();
    let parsed: { ok?: boolean; error?: string } | null = null;
    try {
      parsed = JSON.parse(rawText) as { ok?: boolean; error?: string };
    } catch {
      return {
        ok: false,
        error: `Calendar bridge returned HTTP ${response.status}.`,
      };
    }

    if (!response.ok || !parsed || parsed.ok !== true) {
      return {
        ok: false,
        error:
          (parsed && typeof parsed.error === 'string' && parsed.error) ||
          `Calendar sync failed (HTTP ${response.status}).`,
      };
    }

    return { ok: true, error: null };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : 'Could not reach /api/approve.',
    };
  }
}
