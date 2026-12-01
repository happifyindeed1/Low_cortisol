import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  ExternalLink,
  Link2,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { formatLocalDueDateTime } from '../lib/dateUtils';
import {
  buildEmbedUrlWithMode,
  clearSavedEmbedUrl,
  fetchSyncedCalendarItems,
  parseGoogleCalendarEmbedUrl,
  readSavedEmbedUrl,
  saveEmbedUrl,
  type GoogleCalendarMode,
  type SyncedAgendaItem,
} from '../lib/googleCalendar';

interface GoogleCalendarViewProps {
  userId: string;
}

export function GoogleCalendarView({ userId }: GoogleCalendarViewProps) {
  const [savedUrl, setSavedUrl] = useState<string | null>(() =>
    readSavedEmbedUrl()
  );
  const [urlInput, setUrlInput] = useState<string>(() =>
    readSavedEmbedUrl() ?? ''
  );
  const [isEditingUrl, setIsEditingUrl] = useState<boolean>(
    () => !readSavedEmbedUrl()
  );
  const [urlError, setUrlError] = useState<string | null>(null);
  const [embedMode, setEmbedMode] = useState<GoogleCalendarMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640
      ? 'AGENDA'
      : 'MONTH'
  );

  const [syncedItems, setSyncedItems] = useState<SyncedAgendaItem[]>([]);
  const [loadingSynced, setLoadingSynced] = useState(true);
  const [refreshingSynced, setRefreshingSynced] = useState(false);
  const [syncedError, setSyncedError] = useState<string | null>(null);

  const loadSynced = useCallback(
    async (isManualRefresh: boolean) => {
      if (isManualRefresh) {
        setRefreshingSynced(true);
      } else {
        setLoadingSynced(true);
      }
      setSyncedError(null);

      const { data, error } = await fetchSyncedCalendarItems(userId);
      if (error) {
        setSyncedError(error);
      } else {
        setSyncedItems(data);
      }

      setLoadingSynced(false);
      setRefreshingSynced(false);
    },
    [userId]
  );

  useEffect(() => {
    let active = true;
    setLoadingSynced(true);
    setSyncedError(null);

    fetchSyncedCalendarItems(userId)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setSyncedError(error);
        } else {
          setSyncedItems(data);
        }
        setLoadingSynced(false);
      })
      .catch(() => {
        if (!active) return;
        setSyncedError('Could not load synced calendar items.');
        setLoadingSynced(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const effectiveEmbedSrc = useMemo(() => {
    if (!savedUrl) return null;
    return buildEmbedUrlWithMode(savedUrl, embedMode);
  }, [savedUrl, embedMode]);

  const handleSaveEmbed = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { url, error } = parseGoogleCalendarEmbedUrl(urlInput);
    if (error || !url) {
      setUrlError(error ?? 'Invalid Google Calendar URL.');
      return;
    }

    saveEmbedUrl(url);
    setSavedUrl(url);
    setUrlInput(url);
    setUrlError(null);
    setIsEditingUrl(false);
  };

  const handleClearEmbed = () => {
    clearSavedEmbedUrl();
    setSavedUrl(null);
    setUrlInput('');
    setUrlError(null);
    setIsEditingUrl(true);
  };

  return (
    <div className="space-y-4">
      {/* A. Live Google Calendar Embed Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        {!savedUrl || isEditingUrl ? (
          <form onSubmit={handleSaveEmbed} className="space-y-3" noValidate>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Link2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold text-slate-900">
                  Connect Google Calendar Embed
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                  Paste your Google Calendar{' '}
                  <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
                    &lt;iframe&gt;
                  </code>{' '}
                  embed snippet or direct embed URL.
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="gcal-embed-input" className="sr-only">
                Google Calendar Embed URL or iframe code
              </label>
              <textarea
                id="gcal-embed-input"
                rows={3}
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                placeholder='https://calendar.google.com/calendar/embed?src=...'
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            {urlError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                <span>{urlError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="flex min-h-[42px] flex-1 items-center justify-center rounded-xl bg-teal-700 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 active:bg-teal-900"
              >
                Save
              </button>

              {(savedUrl || urlInput.trim() !== '') && (
                <button
                  type="button"
                  onClick={handleClearEmbed}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}

              {savedUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setUrlInput(savedUrl);
                    setUrlError(null);
                    setIsEditingUrl(false);
                  }}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className="inline-flex rounded-xl bg-slate-100 p-0.5"
                role="group"
                aria-label="Google Calendar embed view mode"
              >
                <button
                  type="button"
                  onClick={() => setEmbedMode('AGENDA')}
                  aria-pressed={embedMode === 'AGENDA'}
                  className={`min-h-[34px] rounded-lg px-2.5 text-xs font-medium transition-colors ${
                    embedMode === 'AGENDA'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Agenda
                </button>
                <button
                  type="button"
                  onClick={() => setEmbedMode('MONTH')}
                  aria-pressed={embedMode === 'MONTH'}
                  className={`min-h-[34px] rounded-lg px-2.5 text-xs font-medium transition-colors ${
                    embedMode === 'MONTH'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Month
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <a
                  href="https://calendar.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-teal-700 transition-colors hover:bg-teal-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open in Google Calendar</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setUrlInput(savedUrl);
                    setUrlError(null);
                    setIsEditingUrl(true);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit URL</span>
                </button>
              </div>
            </div>

            {effectiveEmbedSrc && (
              <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50">
                <iframe
                  title="Google Calendar"
                  src={effectiveEmbedSrc}
                  className="h-[520px] w-full border-0"
                  loading="lazy"
                />
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-slate-500">
              Blank frame? Make sure you&apos;re signed into your Google account
              in this browser or tap Open in Google Calendar.
            </p>
          </div>
        )}
      </div>

      {/* B. Synced Events & Deadlines List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 px-0.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Synced with Google Calendar
            </h2>
            <p className="text-xs text-slate-500">
              {loadingSynced
                ? 'Loading synced events...'
                : `${syncedItems.length} ${syncedItems.length === 1 ? 'item' : 'items'}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadSynced(true)}
            disabled={loadingSynced || refreshingSynced}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 active:bg-slate-100 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshingSynced ? 'animate-spin' : ''}`}
            />
            <span>{refreshingSynced ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>

        {loadingSynced ? (
          <div
            className="space-y-2.5"
            aria-label="Loading synced calendar items"
          >
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs"
              >
                <div className="flex justify-between gap-2">
                  <div className="h-4 w-24 rounded-full bg-slate-200" />
                  <div className="h-4 w-20 rounded-full bg-slate-100" />
                </div>
                <div className="mt-2 h-4 w-3/4 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        ) : syncedError ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div className="flex-1">
                <p>{syncedError}</p>
                <button
                  type="button"
                  onClick={() => void loadSynced(false)}
                  className="mt-1.5 font-medium text-rose-700 underline"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        ) : syncedItems.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-center shadow-xs">
            <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <CalendarIcon className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-900">
              No synced events yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Approve items in Triage or add deadlines to see them listed here.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {syncedItems.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {item.dateIso
                        ? formatLocalDueDateTime(item.dateIso)
                        : 'No date set'}
                    </span>
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      item.badge === 'Approved Triage'
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-teal-50 text-teal-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-2">
                  <p
                    className={`min-w-0 flex-1 text-sm font-semibold ${
                      item.isCompleted
                        ? 'text-slate-400 line-through'
                        : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </p>
                  {item.isCompleted && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      <CheckCircle2 className="h-3 w-3 text-teal-600" />
                      Done
                    </span>
                  )}
                </div>

                {item.source && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Source: {item.source}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
