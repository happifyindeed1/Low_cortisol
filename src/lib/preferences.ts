import { supabase } from './supabase';

export const PREFERENCES_MIGRATION_SQL = `alter table public.preferences
  add column if not exists preferences_text text not null default '';

create unique index if not exists preferences_user_id_key
  on public.preferences (user_id);

notify pgrst, 'reload schema';`;

export interface TriagePreferences {
  preferences_text: string;
  updated_at: string | null;
}

function formatPreferencesError(error: {
  code?: string;
  message?: string;
  details?: string;
}): string {
  const text = `${error.message ?? ''} ${error.details ?? ''}`.toLowerCase();

  if (
    text.includes('preferences_text') &&
    (error.code === 'PGRST204' ||
      error.code === '42703' ||
      text.includes('column') ||
      text.includes('schema cache'))
  ) {
    return 'The `preferences_text` column is missing on `public.preferences`. Run the SQL migration in Supabase SQL Editor and try again.';
  }

  if (
    error.code === '42P10' ||
    text.includes('on conflict') ||
    text.includes('unique or exclusion constraint')
  ) {
    return 'Missing unique index on `public.preferences(user_id)`. Run the SQL migration in Supabase SQL Editor so preferences can upsert cleanly.';
  }

  return error.message ?? 'Unexpected error while accessing preferences.';
}

export async function fetchTriagePreferences(
  userId: string
): Promise<{ data: TriagePreferences | null; error: string | null }> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('preferences')
    .select('preferences_text, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    return { data: null, error: formatPreferencesError(error) };
  }

  if (!data) {
    return { data: null, error: null };
  }

  return {
    data: {
      preferences_text: data.preferences_text ?? '',
      updated_at: data.updated_at ?? null,
    },
    error: null,
  };
}

export async function saveTriagePreferences(
  userId: string,
  preferencesText: string
): Promise<{ data: TriagePreferences | null; error: string | null }> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('preferences')
    .upsert(
      {
        user_id: userId,
        preferences_text: preferencesText,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select('preferences_text, updated_at')
    .single();

  if (error) {
    return { data: null, error: formatPreferencesError(error) };
  }

  return {
    data: {
      preferences_text: data.preferences_text ?? preferencesText,
      updated_at: data.updated_at ?? null,
    },
    error: null,
  };
}
