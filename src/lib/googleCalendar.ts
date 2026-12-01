import { fetchDeadlines, isDeadlineCompleted } from './deadlines';
import { supabase } from './supabase';

export const GCAL_EMBED_STORAGE_KEY = 'low_cortisol_gcal_embed_url';

export type GoogleCalendarMode = 'AGENDA' | 'MONTH';

export type SyncedAgendaBadge = 'Deadline' | 'Approved Triage';

export interface SyncedAgendaItem {
  id: string;
  title: string;
  dateIso: string | null;
  badge: SyncedAgendaBadge;
  source: string | null;
  isCompleted: boolean;
}

export function parseGoogleCalendarEmbedUrl(rawInput: string): {
  url: string | null;
  error: string | null;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      url: null,
      error: 'Please paste your Google Calendar embed URL or <iframe> snippet.',
    };
  }

  let candidate = trimmed;
  if (/<iframe\b/i.test(trimmed)) {
    const match = trimmed.match(
      /\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i
    );
    const extracted = match?.[1] ?? match?.[2] ?? match?.[3] ?? '';
    if (!extracted) {
      return {
        url: null,
        error: 'Could not find a src="..." URL inside the pasted <iframe> snippet.',
      };
    }
    candidate = extracted.trim();
  }

  candidate = candidate.replace(/&amp;/gi, '&');

  if (!candidate.startsWith('https://calendar.google.com/')) {
    return {
      url: null,
      error: 'URL must start with https://calendar.google.com/',
    };
  }

  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol !== 'https:' ||
      parsed.hostname !== 'calendar.google.com'
    ) {
      return {
        url: null,
        error: 'URL must start with https://calendar.google.com/',
      };
    }
    return { url: parsed.toString(), error: null };
  } catch {
    return {
      url: null,
      error: 'Invalid URL format. Paste a valid Google Calendar embed link.',
    };
  }
}

export function buildEmbedUrlWithMode(
  baseUrl: string,
  mode: GoogleCalendarMode
): string {
  try {
    const parsed = new URL(baseUrl);
    parsed.searchParams.set('mode', mode);
    return parsed.toString();
  } catch {
    return baseUrl;
  }
}

export function readSavedEmbedUrl(): string | null {
  try {
    const raw = window.localStorage.getItem(GCAL_EMBED_STORAGE_KEY);
    if (!raw) return null;
    const { url } = parseGoogleCalendarEmbedUrl(raw);
    return url;
  } catch {
    return null;
  }
}

export function saveEmbedUrl(url: string): void {
  try {
    window.localStorage.setItem(GCAL_EMBED_STORAGE_KEY, url);
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export function clearSavedEmbedUrl(): void {
  try {
    window.localStorage.removeItem(GCAL_EMBED_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}

function normalizeTitleKey(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ');
}

export async function fetchSyncedCalendarItems(
  userId: string
): Promise<{ data: SyncedAgendaItem[]; error: string | null }> {
  if (!supabase) {
    return { data: [], error: 'Supabase is not configured.' };
  }

  const [deadlinesRes, triageRes] = await Promise.all([
    fetchDeadlines(userId),
    supabase
      .from('triage_items')
      .select('id, user_id, source, title, event_date, status')
      .eq('user_id', userId)
      .eq('status', 'approved')
      .order('event_date', { ascending: true, nullsFirst: false }),
  ]);

  if (deadlinesRes.error) {
    return { data: [], error: deadlinesRes.error };
  }

  if (triageRes.error) {
    return { data: [], error: triageRes.error.message };
  }

  const merged: SyncedAgendaItem[] = [];
  const seenTitles = new Set<string>();

  for (const dl of deadlinesRes.data) {
    const key = normalizeTitleKey(dl.title);
    if (key) {
      seenTitles.add(key);
    }
    merged.push({
      id: `deadline-${dl.id}`,
      title: dl.title,
      dateIso: dl.due_at || null,
      badge: 'Deadline',
      source: dl.source,
      isCompleted: isDeadlineCompleted(dl),
    });
  }

  const triageRows = (triageRes.data ?? []) as Array<{
    id: string;
    source: string | null;
    title: string | null;
    event_date: string | null;
  }>;

  for (const row of triageRows) {
    const title = String(row.title ?? '').trim();
    if (!title) continue;

    const key = normalizeTitleKey(title);
    if (seenTitles.has(key)) {
      continue;
    }
    seenTitles.add(key);

    merged.push({
      id: `triage-${row.id}`,
      title,
      dateIso:
        row.event_date != null && String(row.event_date).trim() !== ''
          ? String(row.event_date)
          : null,
      badge: 'Approved Triage',
      source:
        row.source != null && String(row.source).trim() !== ''
          ? String(row.source)
          : null,
      isCompleted: false,
    });
  }

  merged.sort((a, b) => {
    if (a.dateIso && b.dateIso) {
      const ta = new Date(a.dateIso).getTime();
      const tb = new Date(b.dateIso).getTime();
      if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) {
        return ta - tb;
      }
    } else if (a.dateIso && !b.dateIso) {
      return -1;
    } else if (!a.dateIso && b.dateIso) {
      return 1;
    }
    return a.title.localeCompare(b.title);
  });

  return { data: merged, error: null };
}
