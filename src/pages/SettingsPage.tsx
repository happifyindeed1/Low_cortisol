import { AlertCircle, Loader2, LogOut, Mail, SlidersHorizontal } from 'lucide-react';
import { WeeklyScheduleSection } from '../components/WeeklyScheduleSection';

interface SettingsPageProps {
  userId: string;
  userEmail: string | undefined;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
  signOutError: string | null;
}

export function SettingsPage({
  userId,
  userEmail,
  onSignOut,
  signingOut,
  signOutError,
}: SettingsPageProps) {
  return (
    <section aria-label="Settings" className="space-y-4">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Account
        </p>

        <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
            <Mail className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-500">Signed in as</p>
            <p className="truncate text-sm font-medium text-slate-900">
              {userEmail ?? 'Unknown user'}
            </p>
          </div>
        </div>

        {signOutError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{signOutError}</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => void onSignOut()}
          disabled={signingOut}
          className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {signingOut ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4" />
          )}
          <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
        </button>
      </div>

      <WeeklyScheduleSection userId={userId} />

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <SlidersHorizontal className="h-5 w-5" />
        </div>
        <h2 className="text-base font-semibold text-slate-900">
          App Preferences
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Notification quiet hours, digest timing, and source preferences will
          appear here in upcoming steps.
        </p>
      </div>
    </section>
  );
}
