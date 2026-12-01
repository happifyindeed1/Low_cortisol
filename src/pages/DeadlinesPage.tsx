import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  X,
} from 'lucide-react';
import { CompletedDeadlinesSection } from '../components/CompletedDeadlinesSection';
import { DeadlineCard } from '../components/DeadlineCard';
import { DeadlineFormDrawer } from '../components/DeadlineFormDrawer';
import { NeedsInfoSection } from '../components/NeedsInfoSection';
import {
  computeDeadlineMetrics,
  deleteDeadline,
  fetchDeadlines,
  isDeadlineCompleted,
  isDeadlineMissingInfo,
  sortRankedDeadlines,
  updateDeadline,
} from '../lib/deadlines';
import type { DeadlineItem } from '../types/deadlines';

interface DeadlinesPageProps {
  userId: string;
}

interface ToastState {
  kind: 'success' | 'warning';
  message: string;
}

export function DeadlinesPage({ userId }: DeadlinesPageProps) {
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toast, setToast] = useState<ToastState | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DeadlineItem | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const { data, error } = await fetchDeadlines(userId);
    if (error) {
      setLoadError(error);
    } else {
      setDeadlines(data);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const { needsInfoItems, rankedItems, completedItems } = useMemo(() => {
    const needsInfo: DeadlineItem[] = [];
    const rankCandidates: DeadlineItem[] = [];
    const completed: DeadlineItem[] = [];

    for (const item of deadlines) {
      if (isDeadlineCompleted(item)) {
        completed.push(item);
      } else if (isDeadlineMissingInfo(item)) {
        needsInfo.push(item);
      } else {
        rankCandidates.push(item);
      }
    }

    needsInfo.sort(
      (a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime()
    );

    const ranked = sortRankedDeadlines(
      rankCandidates.map((item) => ({
        item,
        metrics: computeDeadlineMetrics(item, nowMs),
      }))
    );

    completed.sort(
      (a, b) => new Date(b.due_at).getTime() - new Date(a.due_at).getTime()
    );

    return {
      needsInfoItems: needsInfo,
      rankedItems: ranked,
      completedItems: completed,
    };
  }, [deadlines, nowMs]);

  const activeCount = needsInfoItems.length + rankedItems.length;

  const handleSavedItem = (
    saved: DeadlineItem,
    isNew: boolean,
    calendarSynced?: boolean
  ) => {
    setDeadlines((prev) => {
      if (isNew) {
        return [...prev, saved];
      }
      return prev.map((row) => (row.id === saved.id ? saved : row));
    });
    setNowMs(Date.now());
    setDrawerOpen(false);
    setEditingItem(null);
    setActionError(null);

    if (isNew) {
      if (calendarSynced) {
        setToast({
          kind: 'success',
          message: 'Deadline saved & added to Google Calendar',
        });
      } else {
        setToast({
          kind: 'warning',
          message: 'Saved to Deadlines (Calendar sync failed)',
        });
      }
    }
  };

  const handleNeedsInfoSaved = (updated: DeadlineItem) => {
    setDeadlines((prev) =>
      prev.map((row) => (row.id === updated.id ? updated : row))
    );
    setNowMs(Date.now());
    setActionError(null);
  };

  const handleToggleComplete = async (item: DeadlineItem) => {
    if (busyId) return;
    const nextStatus = isDeadlineCompleted(item) ? 'open' : 'done';
    setBusyId(item.id);
    setActionError(null);

    const { data, error } = await updateDeadline(userId, item.id, {
      status: nextStatus,
    });

    if (error) {
      setActionError(error);
    } else if (data) {
      setDeadlines((prev) =>
        prev.map((row) => (row.id === data.id ? data : row))
      );
    }
    setBusyId(null);
  };

  const handleDelete = async (item: DeadlineItem) => {
    if (busyId) return;
    setBusyId(item.id);
    setActionError(null);

    const { error } = await deleteDeadline(userId, item.id);
    if (error) {
      setActionError(error);
    } else {
      setDeadlines((prev) => prev.filter((row) => row.id !== item.id));
    }
    setBusyId(null);
  };

  const openCreateDrawer = () => {
    setEditingItem(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: DeadlineItem) => {
    setEditingItem(item);
    setDrawerOpen(true);
  };

  return (
    <section aria-label="Deadlines" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {loading
              ? 'Loading deadlines...'
              : activeCount === 0
                ? 'All clear'
                : `${activeCount} active ${activeCount === 1 ? 'deadline' : 'deadlines'}`}
          </p>
          <p className="text-xs text-slate-500">
            Ranked by hours needed, time left &amp; importance
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateDrawer}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 active:bg-teal-900"
        >
          <Plus className="h-4 w-4" />
          <span>Add Deadline</span>
        </button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{actionError}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3" aria-label="Loading deadlines skeleton">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <div className="h-7 w-7 rounded-full bg-slate-200" />
                <div className="flex-1 space-y-2.5">
                  <div className="flex gap-2">
                    <div className="h-4 w-16 rounded-full bg-slate-200" />
                    <div className="h-4 w-20 rounded-full bg-slate-200" />
                  </div>
                  <div className="h-4 w-3/4 rounded bg-slate-200" />
                  <div className="h-3 w-1/2 rounded bg-slate-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="flex-1">
              <p>{loadError}</p>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="mt-2 font-medium text-rose-700 underline"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <NeedsInfoSection
            userId={userId}
            items={needsInfoItems}
            onSaved={handleNeedsInfoSaved}
          />

          <div className="space-y-2.5">
            {rankedItems.length > 0 && (
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Priority Ranked ({rankedItems.length})
                </h2>
              </div>
            )}

            {rankedItems.length === 0 && needsInfoItems.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-xs">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                  {completedItems.length > 0 ? (
                    <CheckCircle2 className="h-6 w-6" />
                  ) : (
                    <Clock className="h-6 w-6" />
                  )}
                </div>
                <h3 className="text-base font-semibold text-slate-900">
                  {completedItems.length > 0
                    ? 'No pending deadlines'
                    : 'No deadlines yet'}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {completedItems.length > 0
                    ? 'Everything on your list is wrapped up. Add a new one anytime.'
                    : 'Add an assignment, exam, or task—or quick-add one from your Calendar classes.'}
                </p>
                <button
                  type="button"
                  onClick={openCreateDrawer}
                  className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-4 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-100/70"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Deadline</span>
                </button>
              </div>
            ) : rankedItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white/80 p-4 text-center text-xs text-slate-500">
                Fill in hours and importance above to see your priority-ranked
                list here.
              </div>
            ) : (
              rankedItems.map(({ item, metrics }, index) => (
                <DeadlineCard
                  key={item.id}
                  item={item}
                  metrics={metrics}
                  rank={index + 1}
                  busy={busyId === item.id}
                  onToggleComplete={handleToggleComplete}
                  onEdit={openEditDrawer}
                  onDelete={handleDelete}
                />
              ))
            )}
          </div>

          <CompletedDeadlinesSection
            items={completedItems}
            busyId={busyId}
            onRestore={handleToggleComplete}
            onDelete={handleDelete}
          />
        </>
      )}

      {drawerOpen && (
        <DeadlineFormDrawer
          userId={userId}
          initialItem={editingItem}
          onClose={() => {
            setDrawerOpen(false);
            setEditingItem(null);
          }}
          onSaved={handleSavedItem}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md px-4"
        >
          <div
            className={`flex items-center justify-between gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium shadow-md ${
              toast.kind === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-amber-200 bg-amber-50 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.kind === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-slate-500 hover:bg-black/5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
