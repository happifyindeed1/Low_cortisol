import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Plus,
  X,
} from 'lucide-react';
import { createQuickDeadline, saveClassLog } from '../lib/timetable';
import {
  formatTimeRange,
  getDefaultDeadlineLocalValue,
} from '../lib/dateUtils';
import type { ClassItem, ClassLogItem } from '../types/timetable';

interface ClassDetailDrawerProps {
  classItem: ClassItem;
  userId: string;
  logDate: string;
  displayDate: string;
  existingLog: ClassLogItem | null;
  onClose: () => void;
  onLogSaved: (log: ClassLogItem) => void;
}

export function ClassDetailDrawer({
  classItem,
  userId,
  logDate,
  displayDate,
  existingLog,
  onClose,
  onLogSaved,
}: ClassDetailDrawerProps) {
  const [noteText, setNoteText] = useState(
    existingLog ? existingLog.notes || existingLog.topic : ''
  );
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteFeedback, setNoteFeedback] = useState<string | null>(null);

  const [deadlineOpen, setDeadlineOpen] = useState(false);
  const [deadlineTitle, setDeadlineTitle] = useState('');
  const [deadlineDueLocal, setDeadlineDueLocal] = useState(() =>
    getDefaultDeadlineLocalValue()
  );
  const [savingDeadline, setSavingDeadline] = useState(false);
  const [deadlineError, setDeadlineError] = useState<string | null>(null);
  const [deadlineFeedback, setDeadlineFeedback] = useState<string | null>(null);

  useEffect(() => {
    setNoteText(existingLog ? existingLog.notes || existingLog.topic : '');
    setNoteError(null);
    setNoteFeedback(null);
  }, [classItem.id, logDate, existingLog]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSaveNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingNote) return;

    setSavingNote(true);
    setNoteError(null);
    setNoteFeedback(null);

    const { data, error } = await saveClassLog(userId, {
      classId: classItem.id,
      logDate,
      content: noteText,
      existingLogId: existingLog?.id,
    });

    if (error) {
      setNoteError(error);
    } else if (data) {
      onLogSaved(data);
      setNoteFeedback(existingLog ? 'Note updated' : 'Note saved');
    }

    setSavingNote(false);
  };

  const handleCreateDeadline = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingDeadline) return;

    const trimmedTitle = deadlineTitle.trim();
    if (!trimmedTitle) {
      setDeadlineError('Please enter an assignment or task title.');
      return;
    }
    if (!deadlineDueLocal) {
      setDeadlineError('Please select a due date and time.');
      return;
    }

    const parsedDue = new Date(deadlineDueLocal);
    if (Number.isNaN(parsedDue.getTime())) {
      setDeadlineError('Please enter a valid due date and time.');
      return;
    }

    setSavingDeadline(true);
    setDeadlineError(null);
    setDeadlineFeedback(null);

    const { error } = await createQuickDeadline(userId, {
      title: trimmedTitle,
      source: classItem.name,
      due_at: parsedDue.toISOString(),
    });

    if (error) {
      setDeadlineError(error);
    } else {
      setDeadlineTitle('');
      setDeadlineDueLocal(getDefaultDeadlineLocalValue());
      setDeadlineOpen(false);
      setDeadlineFeedback('Deadline saved! Prioritize it in the Deadlines tab.');
    }

    setSavingDeadline(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="class-drawer-title"
      onClick={onClose}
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
            <h2
              id="class-drawer-title"
              className="truncate text-lg font-semibold text-slate-900"
            >
              {classItem.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {formatTimeRange(classItem.start_time, classItem.end_time)}
              </span>
              <span>{displayDate}</span>
              {classItem.room && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {classItem.room}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close class details"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75dvh] space-y-5 overflow-y-auto px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4">
          {/* Section A: What was taught today */}
          <form onSubmit={handleSaveNote} className="space-y-3" noValidate>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="class-daily-note"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900"
              >
                <BookOpen className="h-4 w-4 text-teal-700" />
                <span>What was taught today</span>
              </label>
              {existingLog && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  Logged
                </span>
              )}
            </div>

            <textarea
              id="class-daily-note"
              rows={4}
              disabled={savingNote}
              value={noteText}
              onChange={(e) => {
                setNoteText(e.target.value);
                if (noteFeedback) setNoteFeedback(null);
              }}
              placeholder="Jot down key topics, chapters covered, or quick reminders..."
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            />

            {noteError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{noteError}</span>
              </div>
            )}

            {noteFeedback && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{noteFeedback}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingNote}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-teal-800 active:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingNote && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{savingNote ? 'Saving...' : 'Save Note'}</span>
            </button>
          </form>

          {/* Section B: + Add Deadline */}
          <div className="border-t border-slate-100 pt-4">
            {!deadlineOpen ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setDeadlineOpen(true);
                    setDeadlineFeedback(null);
                    setDeadlineError(null);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-teal-300 bg-teal-50/50 px-4 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-50 active:bg-teal-100/70"
                >
                  <Plus className="h-4 w-4" />
                  <span>+ Add Deadline</span>
                </button>

                {deadlineFeedback && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{deadlineFeedback}</span>
                  </div>
                )}
              </div>
            ) : (
              <form
                onSubmit={handleCreateDeadline}
                className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5"
                noValidate
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                    <CalendarClock className="h-4 w-4 text-teal-700" />
                    Quick Deadline
                  </span>
                  <span className="max-w-[180px] truncate rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-800">
                    {classItem.name}
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="deadline-title"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Assignment / Task Title
                  </label>
                  <input
                    id="deadline-title"
                    type="text"
                    required
                    disabled={savingDeadline}
                    value={deadlineTitle}
                    onChange={(e) => setDeadlineTitle(e.target.value)}
                    placeholder="e.g., Lab 4 submission"
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="deadline-due"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Due Date &amp; Time
                  </label>
                  <input
                    id="deadline-due"
                    type="datetime-local"
                    required
                    disabled={savingDeadline}
                    value={deadlineDueLocal}
                    onChange={(e) => setDeadlineDueLocal(e.target.value)}
                    className="min-h-[42px] w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
                  />
                </div>

                {deadlineError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{deadlineError}</span>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={savingDeadline}
                    onClick={() => {
                      setDeadlineOpen(false);
                      setDeadlineError(null);
                    }}
                    className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingDeadline}
                    className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 text-xs font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
                  >
                    {savingDeadline && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span>{savingDeadline ? 'Adding...' : 'Add Deadline'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
