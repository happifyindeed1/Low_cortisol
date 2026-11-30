import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { formatLocalDueDateTime } from '../lib/dateUtils';
import {
  fetchTriagePreferences,
  saveTriagePreferences,
} from '../lib/preferences';

interface TriagePreferencesSectionProps {
  userId: string;
}

const PREFERENCES_PLACEHOLDER = `Examples:
• Hackathons: Prefer AI/ML, Web, or DevTools tracks; online or weekend events near campus; team size 2–4.
• Always keep: Exam schedules, lab changes, Data Structures & Maths announcements, scholarship deadlines.
• Ignore: Unrelated club promos, spam newsletters, and paid webinar ads.`;

export function TriagePreferencesSection({
  userId,
}: TriagePreferencesSectionProps) {
  const [savedText, setSavedText] = useState('');
  const [draftText, setDraftText] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const loadPreferences = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    const { data, error } = await fetchTriagePreferences(userId);
    if (error) {
      setLoadError(error);
    } else if (data) {
      setSavedText(data.preferences_text);
      setDraftText(data.preferences_text);
      setUpdatedAt(data.updated_at);
    } else {
      setSavedText('');
      setDraftText('');
      setUpdatedAt(null);
    }

    setLoading(false);
  }, [userId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    fetchTriagePreferences(userId)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setLoadError(error);
        } else if (data) {
          setSavedText(data.preferences_text);
          setDraftText(data.preferences_text);
          setUpdatedAt(data.updated_at);
        } else {
          setSavedText('');
          setDraftText('');
          setUpdatedAt(null);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Could not load preferences. Please try again.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const hasUnsavedChanges = draftText !== savedText;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || saving || !hasUnsavedChanges) return;

    setSaving(true);
    setSaveError(null);
    setSavedFeedback(false);

    const { data, error } = await saveTriagePreferences(userId, draftText);
    if (error) {
      setSaveError(error);
    } else if (data) {
      setSavedText(data.preferences_text);
      setDraftText(data.preferences_text);
      setUpdatedAt(data.updated_at);
      setSavedFeedback(true);
    }

    setSaving(false);
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-900">
            AI Triage Preferences
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            The hourly AI uses this to filter emails and hackathons and
            generate personalized perks &amp; downsides.
          </p>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="mt-4 flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadPreferences()}
            className="shrink-0 font-medium text-rose-700 underline"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div
          className="mt-4 space-y-3"
          aria-label="Loading AI triage preferences"
        >
          <div className="h-36 w-full animate-pulse rounded-xl bg-slate-100" />
          <div className="h-[46px] w-full animate-pulse rounded-xl bg-slate-100" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
          <div>
            <label htmlFor="triage-preferences-text" className="sr-only">
              AI Triage Preferences
            </label>
            <textarea
              id="triage-preferences-text"
              rows={6}
              disabled={saving}
              value={draftText}
              onChange={(e) => {
                setDraftText(e.target.value);
                if (savedFeedback) setSavedFeedback(false);
                if (saveError) setSaveError(null);
              }}
              placeholder={PREFERENCES_PLACEHOLDER}
              className="min-h-[144px] w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            />
            {updatedAt && (
              <p className="mt-1 text-[11px] text-slate-400">
                Last saved {formatLocalDueDateTime(updatedAt)}
              </p>
            )}
          </div>

          {saveError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{saveError}</span>
            </div>
          )}

          {savedFeedback && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-900"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Saved</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving || !hasUnsavedChanges}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-teal-800 active:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
