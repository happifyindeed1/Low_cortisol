import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Loader2,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { formatLogDate } from '../lib/dateUtils';
import type { ClassItem, ClassLogItem } from '../types/timetable';

interface ClassLogHistorySectionProps {
  logs: ClassLogItem[];
  classes: ClassItem[];
  loading: boolean;
  error: string | null;
  deletingLogId: string | null;
  onRetry: () => void;
  onEditLog: (log: ClassLogItem) => void;
  onDeleteLog: (log: ClassLogItem) => Promise<void>;
}

export function ClassLogHistorySection({
  logs,
  classes,
  loading,
  error,
  deletingLogId,
  onRetry,
  onEditLog,
  onDeleteLog,
}: ClassLogHistorySectionProps) {
  const [selectedClassName, setSelectedClassName] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const classById = useMemo(() => {
    const map: Record<string, ClassItem> = {};
    for (const cls of classes) {
      map[cls.id] = cls;
    }
    return map;
  }, [classes]);

  const classNameOptions = useMemo(() => {
    const names = new Set<string>();
    for (const cls of classes) {
      const trimmed = cls.name.trim();
      if (trimmed) names.add(trimmed);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [classes]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return logs.filter((log) => {
      const clsName = classById[log.class_id]?.name ?? '';
      if (selectedClassName !== 'all' && clsName !== selectedClassName) {
        return false;
      }
      if (!q) return true;
      const inTopic = log.topic.toLowerCase().includes(q);
      const inNotes = (log.notes ?? '').toLowerCase().includes(q);
      return inTopic || inNotes;
    });
  }, [logs, classById, selectedClassName, searchQuery]);

  const hasFilters =
    selectedClassName !== 'all' || searchQuery.trim().length > 0;

  return (
    <section aria-label="Recent Class Logs" className="space-y-3 pt-2">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Recent Class Logs
          </h2>
          {!loading && !error && (
            <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[11px] font-medium text-slate-700">
              {filteredLogs.length}
            </span>
          )}
        </div>
      </div>

      {/* Filter dropdown + search bar */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="history-class-filter" className="sr-only">
            Filter logs by class
          </label>
          <select
            id="history-class-filter"
            value={selectedClassName}
            onChange={(e) => setSelectedClassName(e.target.value)}
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-xs focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          >
            <option value="all">All Classes</option>
            {classNameOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="relative min-w-0">
          <label htmlFor="history-search" className="sr-only">
            Search class logs
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            id="history-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topic or notes..."
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white pl-8 pr-8 text-xs text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2.5" aria-label="Loading class logs">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
            >
              <div className="flex justify-between gap-2">
                <div className="h-4 w-24 rounded-full bg-slate-200" />
                <div className="h-4 w-20 rounded-full bg-slate-100" />
              </div>
              <div className="mt-2.5 h-4 w-3/4 rounded bg-slate-200" />
              <div className="mt-1.5 h-3 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="flex-1">
              <p>{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-1.5 font-medium text-rose-700 underline"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <BookOpen className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">
            No class logs yet. Tap Log Today after a class to start tracking.
          </p>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white/80 p-5 text-center">
          <p className="text-xs font-medium text-slate-600">
            No class logs match your search or filter.
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedClassName('all');
                setSearchQuery('');
              }}
              className="mt-2 text-xs font-semibold text-teal-700 underline"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredLogs.map((log) => {
            const className = classById[log.class_id]?.name ?? 'Class';
            const isDeleting = deletingLogId === log.id;
            const confirming = confirmDeleteId === log.id;

            return (
              <article
                key={log.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="max-w-[180px] truncate rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                        {className}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Calendar className="h-3 w-3 text-slate-400" />
                        <span>{formatLogDate(log.log_date)}</span>
                      </span>
                    </div>

                    <p className="mt-2 text-sm font-semibold leading-snug text-slate-900">
                      {log.topic}
                    </p>

                    {log.notes && (
                      <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                        {log.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => onEditLog(log)}
                      aria-label={`Edit log for ${className}`}
                      title="Edit log"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() =>
                        setConfirmDeleteId((prev) =>
                          prev === log.id ? null : log.id
                        )
                      }
                      aria-label={`Delete log for ${className}`}
                      title="Delete log"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {confirming && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
                    <span className="text-xs font-medium text-rose-900">
                      Delete this log?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[32px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void onDeleteLog(log);
                        }}
                        className="flex min-h-[32px] items-center gap-1 rounded-lg bg-rose-600 px-2.5 text-xs font-medium text-white hover:bg-rose-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
