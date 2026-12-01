import { useState, type ComponentType } from 'react';
import type { User } from '@supabase/supabase-js';
import { Calendar, Clock, Inbox, Loader2, LogOut, Settings } from 'lucide-react';
import type { TabId } from '../types/navigation';
import { TriagePage } from '../pages/TriagePage';
import { CalendarPage } from '../pages/CalendarPage';
import { DeadlinesPage } from '../pages/DeadlinesPage';
import { SettingsPage } from '../pages/SettingsPage';

interface AppShellProps {
  user: User;
  onSignOut: () => Promise<{ error: string | null }>;
}

interface NavTab {
  id: TabId;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

const TABS: NavTab[] = [
  { id: 'triage', label: 'Triage', icon: Inbox },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'deadlines', label: 'Deadlines', icon: Clock },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({ user, onSignOut }: AppShellProps) {
  const [activeTab, setActiveTab] = useState<TabId>('triage');
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const activeTitle =
    TABS.find((tab) => tab.id === activeTab)?.label ?? 'Triage';

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(null);
    const { error } = await onSignOut();
    if (error) {
      setSignOutError(error);
      setSigningOut(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-slate-50 sm:border-x sm:border-slate-200/80 sm:shadow-sm">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.png.jpeg"
              alt="Low Cortisol"
              className="h-8 w-8 shrink-0 rounded-lg object-cover shadow-xs"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight tracking-tight text-slate-900">
                Low Cortisol
              </p>
              <h1 className="truncate text-xs font-medium text-slate-500">
                {activeTitle}
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200/70 disabled:opacity-50"
          >
            {signingOut ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <LogOut className="h-5 w-5" />
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        {activeTab === 'triage' && <TriagePage userId={user.id} />}
        {activeTab === 'calendar' && (
          <CalendarPage
            userId={user.id}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}
        {activeTab === 'deadlines' && <DeadlinesPage userId={user.id} />}
        {activeTab === 'settings' && (
          <SettingsPage
            userId={user.id}
            userEmail={user.email}
            onSignOut={handleSignOut}
            signingOut={signingOut}
            signOutError={signOutError}
          />
        )}
      </main>

      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <div className="grid grid-cols-4 px-2 py-1.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-teal-700'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-teal-50 text-teal-700' : 'bg-transparent'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
