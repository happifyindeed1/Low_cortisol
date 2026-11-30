import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, AlertTriangle, Check, Clock, Loader2 } from 'lucide-react';
import { formatLocalDueDateTime } from '../lib/dateUtils';
import { updateDeadline } from '../lib/deadlines';
import type { DeadlineItem, ImportanceLevel } from '../types/deadlines';

interface NeedsInfoSectionProps {
  userId: string;
  items: DeadlineItem[];
  onSaved: (updated: DeadlineItem) => void;
}

interface NeedsInfoCardProps {
  userId: string;
  item: DeadlineItem;
  onSaved: (updated: DeadlineItem) => void;
}

const IMPORTANCE_OPTIONS: Array<{ value: ImportanceLevel; label: string }> = [
  { value: 1, label: '1 - Low' },
  { value: 2, label: '2 - Med' },
  { value: 3, label: '3 - High' },
];

function NeedsInfoCard({ userId, item, onSaved }: NeedsInfoCardProps) {
  const [hoursInput, setHoursInput] = useState(
    item.hours_needed != null && item.hours_needed > 0
      ? String(item.hours_needed)
      : ''
  );
  const [importance, setImportance] = useState<ImportanceLevel | null>(
    item.importance
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setHoursInput(
      item.hours_needed != null && item.hours_needed > 0
        ? String(item.hours_needed)
        : ''
    );
    setImportance(item.importance);
    setError(null);
  }, [item.id, item.hours_needed, item.importance]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const parsedHours = Number(hoursInput);
    if (!Number.isFinite(parsedHours) || parsedHours <= 0) {
      setError('Enter estimated hours (e.g., 0.5 or 2).');
      return;
    }
    if (importance === null) {
      setError('Pick an importance level (1–3).');
      return;
    }

    setSaving(true);
    setError(null);

    const { data, error: saveError } = await updateDeadline(userId, item.id, {
      hours_needed: parsedHours,
      importance,
    });

    if (saveError) {
      setError(saveError);
      setSaving(false);
      return;
    }

    if (data) {
      onSaved(data);
    }
    setSaving(false);
  };

  return (
    <form
      onSubmit={handleSave}
      noValidate
      className="rounded-xl border border-amber-200/90 bg-white p-3.5 shadow-xs"
    >
      <div className="flex flex-wrap items-center gap-2">
        {item.source && (
          <span className="max-w-full truncate rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
            {item.source}
          </span>
        )}
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
          <Clock className="h-3 w-3 text-slate-400" />
          {formatLocalDueDateTime(item.due_at)}
        </span>
      </div>

      <p className="mt-1.5 text-sm font-semibold text-slate-900">{item.title}</p>

      <div className="mt-3 space-y-2.5">
        <div className="min-w-0">
          <label
            htmlFor={`hours-${item.id}`}
            className="mb-1 block text-[11px] font-medium text-slate-600"
          >
            Hours Needed
          </label>
          <input
            id={`hours-${item.id}`}
            type="number"
            inputMode="decimal"
            step="0.25"
            min="0.25"
            disabled={saving}
            value={hoursInput}
            onChange={(e) => {
              setHoursInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g., 1.5"
            className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 disabled:opacity-60"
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
                  onClick={() => {
                    setImportance(opt.value);
                    if (error) setError(null);
                  }}
                  aria-pressed={selected}
                  className={`min-h-[38px] rounded-lg border px-2 text-xs font-medium transition-colors disabled:opacity-60 ${
                    selected
                      ? 'border-amber-600 bg-amber-600 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-amber-700 active:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          <span>{saving ? 'Saving...' : 'Save'}</span>
        </button>
      </div>
    </form>
  );
}

export function NeedsInfoSection({
  userId,
  items,
  onSaved,
}: NeedsInfoSectionProps) {
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Needs Info"
      className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-200/70 text-amber-900">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-amber-950">
              Needs Info ({items.length})
            </h2>
            <p className="text-[11px] text-amber-800">
              Add hours &amp; importance to rank these tasks.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-3">
        {items.map((item) => (
          <NeedsInfoCard
            key={item.id}
            userId={userId}
            item={item}
            onSaved={onSaved}
          />
        ))}
      </div>
    </section>
  );
}
