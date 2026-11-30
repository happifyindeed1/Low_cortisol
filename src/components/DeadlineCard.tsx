import { useState } from 'react';
import {
  Check,
  Clock,
  Flame,
  Loader2,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  formatHoursChip,
  formatLocalDueDateTime,
  formatTimeLeft,
} from '../lib/dateUtils';
import type { DeadlineItem, DeadlineMetrics } from '../types/deadlines';

interface DeadlineCardProps {
  item: DeadlineItem;
  metrics: DeadlineMetrics;
  rank: number;
  busy: boolean;
  onToggleComplete: (item: DeadlineItem) => Promise<void>;
  onEdit: (item: DeadlineItem) => void;
  onDelete: (item: DeadlineItem) => Promise<void>;
}

export function DeadlineCard({
  item,
  metrics,
  rank,
  busy,
  onToggleComplete,
  onEdit,
  onDelete,
}: DeadlineCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const borderClass =
    metrics.urgencyTier === 'overdue'
      ? 'border-rose-300 bg-rose-50/30'
      : metrics.urgencyTier === 'high'
        ? 'border-amber-200 bg-white'
        : 'border-slate-200/80 bg-white';

  const timePillClass =
    metrics.urgencyTier === 'overdue'
      ? 'border border-rose-200 bg-rose-100 text-rose-800'
      : metrics.urgencyTier === 'high'
        ? 'bg-amber-50 text-amber-800'
        : metrics.urgencyTier === 'medium'
          ? 'bg-teal-50 text-teal-800'
          : 'bg-slate-100 text-slate-700';

  const urgencyBadge =
    metrics.urgencyTier === 'overdue'
      ? { label: 'Urgent', cls: 'bg-rose-50 text-rose-700' }
      : metrics.urgencyTier === 'high'
        ? { label: 'High priority', cls: 'bg-amber-50 text-amber-800' }
        : metrics.urgencyTier === 'medium'
          ? { label: 'Steady', cls: 'bg-teal-50 text-teal-700' }
          : { label: 'On track', cls: 'bg-slate-100 text-slate-600' };

  return (
    <article
      className={`rounded-2xl border p-4 shadow-xs transition-colors ${borderClass}`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => void onToggleComplete(item)}
          disabled={busy}
          aria-label={`Mark "${item.title}" as completed`}
          title="Mark completed"
          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 bg-white text-transparent transition-colors hover:border-teal-600 hover:bg-teal-50 hover:text-teal-700 disabled:opacity-50"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-700" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              #{rank}
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${timePillClass}`}
            >
              {metrics.isOverdue ? 'Overdue' : formatTimeLeft(metrics.rawHoursLeft)}
            </span>

            {item.source && (
              <span className="max-w-[160px] truncate rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-teal-800">
                {item.source}
              </span>
            )}
          </div>

          <h3 className="mt-1.5 text-base font-semibold leading-snug text-slate-900">
            {item.title}
          </h3>

          <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>{formatLocalDueDateTime(item.due_at)}</span>
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {item.hours_needed != null && (
              <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">
                {formatHoursChip(item.hours_needed)}
              </span>
            )}
            {item.importance != null && (
              <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">
                Imp: {item.importance}/3
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium ${urgencyBadge.cls}`}
            >
              {metrics.urgencyTier === 'overdue' || metrics.urgencyTier === 'high' ? (
                <Flame className="h-3 w-3" />
              ) : null}
              {urgencyBadge.label}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(item)}
            disabled={busy}
            aria-label={`Edit "${item.title}"`}
            title="Edit deadline"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setConfirmDelete((prev) => !prev)}
            disabled={busy}
            aria-label={`Delete "${item.title}"`}
            title="Delete deadline"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {confirmDelete && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3 py-2">
          <span className="text-xs font-medium text-rose-900">
            Delete this deadline?
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmDelete(false)}
              className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void onDelete(item)}
              className="flex min-h-[34px] items-center gap-1 rounded-lg bg-rose-600 px-2.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {busy && <Loader2 className="h-3 w-3 animate-spin" />}
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
