import { supabase } from './supabase';
import type { ApproveBridgeResponse, TriageItem } from '../types/triage';

function normalizeStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val
      .map((entry) => (typeof entry === 'string' ? entry.trim() : String(entry ?? '').trim()))
      .filter((entry) => entry.length > 0);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    return trimmed
      .split(/\r?\n|•|;/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }
  return [];
}

function normalizeTriageRow(raw: Record<string, unknown>): TriageItem {
  return {
    id: String(raw.id),
    user_id: String(raw.user_id),
    source: raw.source != null && String(raw.source).trim() !== '' ? String(raw.source) : 'gmail',
    title: String(raw.title ?? ''),
    summary:
      raw.summary != null && String(raw.summary).trim() !== ''
        ? String(raw.summary)
        : null,
    perks: normalizeStringArray(raw.perks),
    downsides: normalizeStringArray(raw.downsides),
    event_date:
      raw.event_date != null && String(raw.event_date).trim() !== ''
        ? String(raw.event_date)
        : null,
    source_url:
      raw.source_url != null && String(raw.source_url).trim() !== ''
        ? String(raw.source_url)
        : null,
    status: raw.status != null ? String(raw.status) : 'pending',
    created_at: String(raw.created_at ?? ''),
  };
}

export async function fetchPendingTriageItems(
  userId: string
): Promise<{ data: TriageItem[]; error: string | null }> {
  if (!supabase) {
    return { data: [], error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('triage_items')
    .select(
      'id, user_id, source, title, summary, perks, downsides, event_date, source_url, status, created_at'
    )
    .eq('user_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    return { data: [], error: error.message };
  }

  return {
    data: (data ?? []).map((row) =>
      normalizeTriageRow(row as Record<string, unknown>)
    ),
    error: null,
  };
}

export async function updateTriageItemStatus(
  userId: string,
  itemId: string,
  status: 'approved' | 'dismissed'
): Promise<{ error: string | null }> {
  if (!supabase) {
    return { error: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('triage_items')
    .update({ status })
    .eq('id', itemId)
    .eq('user_id', userId);

  return { error: error ? error.message : null };
}

export async function callApproveBridge(
  item: TriageItem
): Promise<{ data: ApproveBridgeResponse | null; error: string | null }> {
  try {
    const response = await fetch('/api/approve', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: item.title,
        summary: item.summary,
        event_date: item.event_date,
        source_url: item.source_url,
      }),
    });

    const rawText = await response.text();
    let parsed: {
      ok?: boolean;
      eventId?: string | null;
      startTime?: string | null;
      error?: string;
    } | null = null;

    try {
      parsed = JSON.parse(rawText) as {
        ok?: boolean;
        eventId?: string | null;
        startTime?: string | null;
        error?: string;
      };
    } catch {
      return {
        data: null,
        error: `Calendar bridge returned an unexpected response (HTTP ${response.status}).`,
      };
    }

    if (!response.ok || !parsed || parsed.ok !== true) {
      return {
        data: null,
        error:
          (parsed && typeof parsed.error === 'string' && parsed.error) ||
          `Failed to add event to Google Calendar (HTTP ${response.status}).`,
      };
    }

    return {
      data: {
        ok: true,
        eventId: parsed.eventId ?? null,
        startTime: parsed.startTime ?? null,
      },
      error: null,
    };
  } catch (err) {
    return {
      data: null,
      error:
        err instanceof Error
          ? err.message
          : 'Network error contacting /api/approve.',
    };
  }
}
