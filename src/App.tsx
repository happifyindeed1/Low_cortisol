import { Loader2 } from 'lucide-react';
import { isSupabaseConfigured } from './lib/supabase';
import { useAuth } from './hooks/useAuth';
import { SetupNotice } from './components/SetupNotice';
import { AuthScreen } from './components/AuthScreen';
import { AppShell } from './components/AppShell';

export function App() {
  const { session, loading, signOut } = useAuth();

  if (!isSupabaseConfigured) {
    return <SetupNotice />;
  }

  if (loading) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md items-center justify-center bg-slate-50">
        <Loader2
          className="h-7 w-7 animate-spin text-teal-700"
          aria-label="Checking session"
        />
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return <AppShell user={session.user} onSignOut={signOut} />;
}

export default App;
