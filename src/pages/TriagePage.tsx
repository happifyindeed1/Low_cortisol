import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  X,
} from 'lucide-react';
import { TriageCard } from '../components/TriageCard';
import { createDeadline } from '../lib/deadlines';
import {
  callApproveBridge,
  fetchPendingTriageItems,
  updateTriageItemStatus,
} from '../lib/triage';
import type { TriageItem } from '../types/triage';

interface TriagePageProps {
  userId: string;
}

interface ToastState {
  kind: 'success' | 'error';
  message: string;
}

export function TriagePage({ userId }: TriagePageProps) {
  const [items, setItems] = useState<TriageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyById, setBusyById] = useState<
    Record<string, 'approve' | 'dismiss'>
  >({});
  const [cardErrorById, setCardErrorById] = useState<Record<string, string>>(
    {}
  );
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((kind: ToastState['kind'], message: string) => {
    setToast({ kind, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadPending = useCallback(
    async (isManualRefresh: boolean) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setLoadError(null);

      const { data, error } = await fetchPendingTriageItems(userId);
      if (error) {
        setLoadError(error);
      } else {
        setItems(data);
      }

      setLoading(false);
      setRefreshing(false);
    },
    [userId]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    fetchPendingTriageItems(userId)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setLoadError(error);
        } else {
          setItems(data);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Could not load pending triage items.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const setCardBusy = (
    itemId: string,
    action: 'approve' | 'dismiss' | null
  ) => {
    setBusyById((prev) => {
      const next = { ...prev };
      if (action === null) {
        delete next[itemId];
      } else {
        next[itemId] = action;
      }
      return next;
    });
  };

  const setCardError = (itemId: string, message: string | null) => {
    setCardErrorById((prev) => {
      const next = { ...prev };
      if (message === null) {
        delete next[itemId];
      } else {
        next[itemId] = message;
      }
      return next;
    });
  };

  const handleDismiss = async (item: TriageItem) => {
    if (busyById[item.id]) return;

    setCardBusy(item.id, 'dismiss');
    setCardError(item.id, null);

    const { error } = await updateTriageItemStatus(userId, item.id, 'dismissed');
    setCardBusy(item.id, null);

    if (error) {
      setCardError(item.id, error);
      showToast('error', `Could not dismiss: ${error}`);
      return;
    }

    setItems((prev) => prev.filter((row) => row.id !== item.id));
    showToast('success', 'Item dismissed.');
  };

  const handleApprove = async (item: TriageItem) => {
    if (busyById[item.id]) return;

    setCardBusy(item.id, 'approve');
    setCardError(item.id, null);

    // Step A: Push to Google Calendar via /api/approve
    const { data: approveData, error: bridgeError } = await callApproveBridge(
      item
    );
    if (bridgeError || !approveData) {
      const msg = bridgeError ?? 'Failed to add event to Google Calendar.';
      setCardBusy(item.id, null);
      setCardError(item.id, msg);
      showToast('error', msg);
      return;
    }

    // Step B: Mark triage item as approved in Supabase
    const { error: statusError } = await updateTriageItemStatus(
      userId,
      item.id,
      'approved'
    );
    if (statusError) {
      setCardBusy(item.id, null);
      setCardError(item.id, statusError);
      showToast(
        'error',
        `Added to Calendar, but could not update triage status: ${statusError}`
      );
      return;
    }

    // Step C: Insert into deadlines leaving hours_needed & importance null
    const fallbackDueAt = new Date(Date.now() + 86_400_000).toISOString();
    const dueAt = item.event_date || approveData.startTime || fallbackDueAt;

    const { error: deadlineError } = await createDeadline(userId, {
      title: item.title,
      source: item.source || 'triage',
      due_at: dueAt,
      hours_needed: null,
      importance: null,
    });

    setCardBusy(item.id, null);
    setItems((prev) => prev.filter((row) => row.id !== item.id));

    if (deadlineError) {
      showToast(
        'error',
        `Added to Google Calendar, but failed to add deadline: ${deadlineError}`
      );
      return;
    }

    showToast('success', 'Added to Google Calendar and Deadlines.');
  };

  return (
    <section aria-label="Triage" className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {loading
              ? 'Loading inbox...'
              : items.length === 0
                ? 'Inbox clear'
                : `${items.length} pending ${items.length === 1 ? 'item' : 'items'}`}
          </p>
          <p className="text-xs text-slate-500">
            Review AI-summarized updates before adding them
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadPending(true)}
          disabled={loading || refreshing}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 active:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
          />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {loading ? (
        <div className="space-y-3" aria-label="Loading triage items skeleton">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
            >
              <div className="flex gap-2">
                <div className="h-4 w-16 rounded-full bg-slate-200" />
                <div className="h-4 w-28 rounded-full bg-slate-100" />
              </div>
              <div className="mt-3 h-4 w-3/4 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-full rounded bg-slate-100" />
              <div className="mt-1.5 h-3 w-5/6 rounded bg-slate-100" />
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="h-11 rounded-xl bg-slate-100" />
                <div className="h-11 rounded-xl bg-slate-200" />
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
                onClick={() => void loadPending(false)}
                className="mt-2 font-medium text-rose-700 underline"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            All caught up! No pending items.
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            New filtered emails and hackathons will appear here after the next
            sync.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <TriageCard
              key={item.id}
              item={item}
              busyAction={busyById[item.id] ?? null}
              cardError={cardErrorById[item.id] ?? null}
              onApprove={handleApprove}
              onDismiss={handleDismiss}
            />
          ))}
        </div>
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
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.kind === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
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
