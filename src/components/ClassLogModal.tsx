import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  Clock,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import { formatTimeRange } from '../lib/dateUtils';
import { deleteClassLog, upsertClassLog } from '../lib/timetable';
import type { ClassItem, ClassLogItem } from '../types/timetable';

interface ClassLogModalProps {
  userId: string;
  classItem: ClassItem;
  defaultDate: string;
  existingLogsForClass: ClassLogItem[];
  initialLog: ClassLogItem | null;
  onClose: () => void;
  onSaved: (saved: ClassLogItem, wasUpdate: boolean) => void;
  onDeleted: (deletedId: string) => void;
  onErrorToast: (message: string) => void;
}

export function ClassLogModal({
  userId,
  classItem,
  defaultDate,
  existingLogsForClass,
  initialLog,
  onClose,
  onSaved,
  onDeleted,
  onErrorToast,
}: ClassLogModalProps) {
  const [logDate, setLogDate] = useState(initialLog?.log_date ?? defaultDate);
  const [topic, setTopic] = useState(initialLog?.topic ?? '');
  const [notes, setNotes] = useState(initialLog?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const busy = saving || deleting;

  const activeLog = useMemo(() => {
    const matchForDate = existingLogsForClass.find(
      (entry) => entry.log_date === logDate
    );
    if (matchForDate) return matchForDate;
    if (initialLog && initialLog.log_date === logDate) {
      return initialLog;
    }
    return null;
  }, [existingLogsForClass, initialLog, logDate]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, busy]);

  const handleDateChange = (nextDate: string) => {
    setLogDate(nextDate);
    setConfirmDelete(false);
    setError(null);

    const existingOnDate = existingLogsForClass.find(
      (entry) => entry.log_date === nextDate
    );
    if (existingOnDate) {
      setTopic(existingOnDate.topic);
      setNotes(existingOnDate.notes ?? '');
    } else if (initialLog && initialLog.log_date === nextDate) {
      setTopic(initialLog.topic);
      setNotes(initialLog.notes ?? '');
    } else {
      setTopic('');
      setNotes('');
    }
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    const trimmedTopic = topic.trim();
    if (!trimmedTopic) {
      setError('Please enter what topic was covered.');
      return;
    }
    if (!logDate) {
      setError('Please choose a date.');
      return;
    }

    setSaving(true);
    setError(null);

    const { data, error: saveError, wasUpdate } = await upsertClassLog(userId, {
      class_id: classItem.id,
      log_date: logDate,
      topic: trimmedTopic,
      notes: notes.trim() || null,
      existingLogId: activeLog?.id,
    });

    setSaving(false);

    if (saveError || !data) {
      const msg = saveError ?? 'Could not save class log.';
      setError(msg);
      onErrorToast(msg);
      return;
    }

    onSaved(data, wasUpdate);
  };

  const handleDelete = async () => {
    if (!activeLog || busy) return;

    setDeleting(true);
    setError(null);

    const { error: deleteErr } = await deleteClassLog(userId, activeLog.id);
    setDeleting(false);

    if (deleteErr) {
      setError(deleteErr);
      onErrorToast(deleteErr);
      return;
    }

    onDeleted(activeLog.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="class-log-modal-title"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-2.5">
          <span className="h-1 w-10 rounded-full bg-slate-200" />
        </div>

        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 pb-3.5 pt-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                <BookOpen className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h2
                  id="class-log-modal-title"
                  className="truncate text-base font-semibold text-slate-900"
                >
                  {classItem.name}
                </h2>
                <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="h-3 w-3 text-slate-400" />
                  <span>
                    {formatTimeRange(classItem.start_time, classItem.end_time)}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close class log modal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSave}
          noValidate
          className="max-h-[78dvh] space-y-4 overflow-y-auto px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4"
        >
          <div className="min-w-0">
            <label
              htmlFor="log-date"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Date
            </label>
            <input
              id="log-date"
              type="date"
              required
              disabled={busy}
              value={logDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="min-h-[44px] w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="log-topic"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Topic Covered
            </label>
            <textarea
              id="log-topic"
              rows={2}
              required
              disabled={busy}
              value={topic}
              onChange={(e) => {
                setTopic(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Selection sort, pointer arithmetic, lab exercise 4"
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="log-notes"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Notes / Takeaway{' '}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="log-notes"
              rows={3}
              disabled={busy}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key formulas, homework hints, or questions to review..."
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {activeLog && confirmDelete && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5">
              <span className="text-xs font-medium text-rose-900">
                Delete this class log?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
                >
                  Keep
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDelete()}
                  className="flex min-h-[34px] items-center gap-1 rounded-lg bg-rose-600 px-2.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {deleting && <Loader2 className="h-3 w-3 animate-spin" />}
                  <span>{deleting ? 'Deleting...' : 'Delete'}</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            {activeLog && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmDelete((prev) => !prev)}
                aria-label="Delete log"
                title="Delete log"
                className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="min-h-[46px] flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={busy}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-teal-800 active:bg-teal-900 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{saving ? 'Saving...' : 'Save Log'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
