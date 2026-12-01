import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Loader2,
  X,
} from 'lucide-react';
import {
  getDefaultDeadlineLocalValue,
  isoToDateTimeLocalValue,
} from '../lib/dateUtils';
import {
  buildManualDeadlineSummary,
  createDeadline,
  syncDeadlineToCalendar,
  updateDeadline,
} from '../lib/deadlines';
import type { DeadlineItem, ImportanceLevel } from '../types/deadlines';

interface DeadlineFormDrawerProps {
  userId: string;
  initialItem: DeadlineItem | null;
  onClose: () => void;
  onSaved: (
    item: DeadlineItem,
    isNew: boolean,
    calendarSynced?: boolean
  ) => void;
}

const IMPORTANCE_OPTIONS: Array<{ value: ImportanceLevel; label: string }> = [
  { value: 1, label: '1 - Low' },
  { value: 2, label: '2 - Med' },
  { value: 3, label: '3 - High' },
];

export function DeadlineFormDrawer({
  userId,
  initialItem,
  onClose,
  onSaved,
}: DeadlineFormDrawerProps) {
  const isEditing = initialItem !== null;

  const [title, setTitle] = useState(initialItem?.title ?? '');
  const [source, setSource] = useState(initialItem?.source ?? '');
  const [dueLocal, setDueLocal] = useState(() =>
    initialItem
      ? isoToDateTimeLocalValue(initialItem.due_at)
      : getDefaultDeadlineLocalValue()
  );
  const [hoursInput, setHoursInput] = useState(
    initialItem?.hours_needed != null && initialItem.hours_needed > 0
      ? String(initialItem.hours_needed)
      : ''
  );
  const [importance, setImportance] = useState<ImportanceLevel | null>(
    initialItem?.importance ?? null
  );
  const [savingPhase, setSavingPhase] = useState<'idle' | 'saving' | 'syncing'>(
    'idle'
  );
  const saving = savingPhase !== 'idle';
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a deadline title.');
      return;
    }

    if (!dueLocal) {
      setError('Please choose a due date and time.');
      return;
    }

    const parsedDate = new Date(dueLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Please enter a valid due date and time.');
      return;
    }

    let parsedHours: number | null = null;
    if (hoursInput.trim() !== '') {
      const n = Number(hoursInput);
      if (!Number.isFinite(n) || n <= 0) {
        setError('Hours needed must be greater than 0 (or leave blank).');
        return;
      }
      parsedHours = n;
    }

    setSavingPhase('saving');
    setError(null);

    if (isEditing && initialItem) {
      const { data, error: updateErr } = await updateDeadline(
        userId,
        initialItem.id,
        {
          title: trimmedTitle,
          source: source.trim() || null,
          due_at: parsedDate.toISOString(),
          hours_needed: parsedHours,
          importance,
        }
      );

      if (updateErr) {
        setError(updateErr);
        setSavingPhase('idle');
        return;
      }

      if (data) {
        onSaved(data, false);
      }
      setSavingPhase('idle');
      return;
    }

    const dueAtIso = parsedDate.toISOString();

    const { data, error: createErr } = await createDeadline(userId, {
      title: trimmedTitle,
      source: source.trim() || null,
      due_at: dueAtIso,
      hours_needed: parsedHours,
      importance,
    });

    if (createErr || !data) {
      setError(createErr ?? 'Could not save deadline.');
      setSavingPhase('idle');
      return;
    }

    setSavingPhase('syncing');
    const syncResult = await syncDeadlineToCalendar({
      title: data.title,
      summary: buildManualDeadlineSummary(parsedHours, importance),
      event_date: dueAtIso,
    });

    onSaved(data, true, syncResult.ok);
    setSavingPhase('idle');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deadline-drawer-title"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-2.5">
          <span className="h-1 w-10 rounded-full bg-slate-200" />
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 pb-3.5 pt-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <CalendarClock className="h-4 w-4" />
            </div>
            <h2
              id="deadline-drawer-title"
              className="text-base font-semibold text-slate-900"
            >
              {isEditing ? 'Edit Deadline' : 'Add Deadline'}
            </h2>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close deadline form"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="max-h-[78dvh] space-y-4 overflow-y-auto px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4"
        >
          <div>
            <label
              htmlFor="dl-title"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Assignment / Task Title
            </label>
            <input
              id="dl-title"
              type="text"
              required
              disabled={saving}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Linear Algebra Problem Set 4"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="dl-source"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Subject / Source{' '}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="dl-source"
              type="text"
              disabled={saving}
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="e.g., Maths, Lab, Hackathon"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="dl-due"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Due Date &amp; Time
            </label>
            <input
              id="dl-due"
              type="datetime-local"
              required
              disabled={saving}
              value={dueLocal}
              onChange={(e) => setDueLocal(e.target.value)}
              className="min-h-[44px] w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            />
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <p className="text-xs font-medium text-slate-700">
              Effort &amp; Importance{' '}
              <span className="font-normal text-slate-400">(optional)</span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Leave blank to park in the yellow Needs Info box for later.
            </p>

            <div className="mt-3 space-y-3">
              <div className="min-w-0">
                <label
                  htmlFor="dl-hours"
                  className="mb-1 block text-[11px] font-medium text-slate-600"
                >
                  Hours Needed
                </label>
                <input
                  id="dl-hours"
                  type="number"
                  inputMode="decimal"
                  step="0.25"
                  min="0.25"
                  disabled={saving}
                  value={hoursInput}
                  onChange={(e) => setHoursInput(e.target.value)}
                  placeholder="e.g., 2"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
                />
              </div>

              <div>
                <span className="mb-1 block text-[11px] font-medium text-slate-600">
                  Importance
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {IMPORTANCE_OPTIONS.map((opt) => {
                    const selected = importance === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          setImportance((prev) =>
                            prev === opt.value ? null : opt.value
                          )
                        }
                        aria-pressed={selected}
                        className={`min-h-[40px] rounded-xl border px-2 text-xs font-medium transition-colors disabled:opacity-60 ${
                          selected
                            ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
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

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="min-h-[46px] flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-teal-800 active:bg-teal-900 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {savingPhase === 'syncing'
                  ? 'Syncing...'
                  : savingPhase === 'saving'
                    ? 'Saving...'
                    : isEditing
                      ? 'Save Changes'
                      : 'Add Deadline'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
