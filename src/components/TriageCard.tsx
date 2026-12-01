import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Check,
  ExternalLink,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { formatLocalDueDateTime } from '../lib/dateUtils';
import type { TriageItem } from '../types/triage';

interface TriageCardProps {
  item: TriageItem;
  busyAction: 'approve' | 'dismiss' | null;
  cardError: string | null;
  onApprove: (item: TriageItem) => Promise<void>;
  onDismiss: (item: TriageItem) => Promise<void>;
}

function isSafeHttpUrl(url: string | null): url is string {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

export function TriageCard({
  item,
  busyAction,
  cardError,
  onApprove,
  onDismiss,
}: TriageCardProps) {
  const isBusy = busyAction !== null;

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-teal-800">
          {item.source}
        </span>

        {item.event_date ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
            <Calendar className="h-3.5 w-3.5 text-teal-700" />
            <span>{formatLocalDueDateTime(item.event_date)}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <Calendar className="h-3.5 w-3.5" />
            <span>No date detected</span>
          </span>
        )}
      </div>

      <h3 className="mt-2 text-base font-semibold leading-snug text-slate-900">
        {item.title}
      </h3>

      {item.summary && (
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          {item.summary}
        </p>
      )}

      {item.perks.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            <Sparkles className="h-3 w-3" />
            <span>Perks</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {item.perks.map((perk, idx) => (
              <span
                key={idx}
                className="inline-flex items-start gap-1 rounded-lg border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-xs leading-snug text-emerald-900"
              >
                <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                <span>{perk}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {item.downsides.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-amber-800">
            <AlertTriangle className="h-3 w-3" />
            <span>Downsides</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {item.downsides.map((downside, idx) => (
              <span
                key={idx}
                className="inline-flex items-start gap-1 rounded-lg border border-amber-200/90 bg-amber-50 px-2.5 py-1 text-xs leading-snug text-amber-950"
              >
                <span className="font-semibold text-amber-700">•</span>
                <span>{downside}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {isSafeHttpUrl(item.source_url) && (
        <div className="mt-3">
          <a
            href={item.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open Email / Source</span>
          </a>
        </div>
      )}

      {cardError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
          <span>{cardError}</span>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => void onDismiss(item)}
          disabled={isBusy}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busyAction === 'dismiss' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <X className="h-4 w-4" />
          )}
          <span>{busyAction === 'dismiss' ? 'Dismissing...' : 'Dismiss'}</span>
        </button>

        <button
          type="button"
          onClick={() => void onApprove(item)}
          disabled={isBusy}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 text-sm font-medium text-white shadow-xs transition-colors hover:bg-teal-800 active:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busyAction === 'approve' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          <span>{busyAction === 'approve' ? 'Approving...' : 'Approve'}</span>
        </button>
      </div>
    </article>
  );
}
