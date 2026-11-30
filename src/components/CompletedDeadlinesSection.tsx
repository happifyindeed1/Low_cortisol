import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Trash2,
} from 'lucide-react';
import { formatLocalDueDateTime } from '../lib/dateUtils';
import type { DeadlineItem } from '../types/deadlines';

interface CompletedDeadlinesSectionProps {
  items: DeadlineItem[];
  busyId: string | null;
  onRestore: (item: DeadlineItem) => Promise<void>;
  onDelete: (item: DeadlineItem) => Promise<void>;
}

export function CompletedDeadlinesSection({
  items,
  busyId,
  onRestore,
  onDelete,
}: CompletedDeadlinesSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (items.length === 0) return null;

  return (
    <section
      aria-label="Completed deadlines"
      className="rounded-2xl border border-slate-200/80 bg-white shadow-xs"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex min-h-[50px] w-full items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <span className="text-sm font-semibold text-slate-700">
          Completed ({items.length})
        </span>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        )}
      </button>

      {expanded && (
        <div className="space-y-2 border-t border-slate-100 p-3">
          {items.map((item) => {
            const busy = busyId === item.id;
            const confirming = confirmDeleteId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onRestore(item)}
                    aria-label={`Restore "${item.title}" to active deadlines`}
                    title="Restore to active"
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white transition-colors hover:bg-teal-700 disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-500 line-through">
                      {item.title}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      {item.source && (
                        <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-slate-600">
                          {item.source}
                        </span>
                      )}
                      <span>{formatLocalDueDateTime(item.due_at)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      setConfirmDeleteId((prev) =>
                        prev === item.id ? null : item.id
                      )
                    }
                    aria-label={`Delete "${item.title}"`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {confirming && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5">
                    <span className="text-[11px] font-medium text-rose-900">
                      Remove permanently?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onDelete(item)}
                        className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-medium text-white"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
