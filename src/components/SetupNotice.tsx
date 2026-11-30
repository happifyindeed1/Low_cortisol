import { KeyRound } from 'lucide-react';

export function SetupNotice() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center bg-slate-50 px-5 py-8">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <KeyRound className="h-6 w-6" />
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Connect Supabase to continue
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          This app needs your Supabase project credentials before sign-in can
          run. No credentials are hardcoded in the codebase.
        </p>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          <p className="font-medium text-slate-900">Required environment variables</p>
          <ul className="mt-2 space-y-1.5 font-mono text-[11px] text-teal-800">
            <li>VITE_SUPABASE_URL</li>
            <li>VITE_SUPABASE_ANON_KEY</li>
          </ul>
        </div>

        <div className="mt-4 space-y-2 text-xs leading-relaxed text-slate-600">
          <p>
            <span className="font-medium text-slate-800">Local development:</span>{' '}
            Copy <code className="rounded bg-slate-100 px-1 py-0.5">.env.example</code>{' '}
            to <code className="rounded bg-slate-100 px-1 py-0.5">.env.local</code>,
            fill in both values, and restart Vite.
          </p>
          <p>
            <span className="font-medium text-slate-800">Vercel deploy:</span>{' '}
            Add both variables under Project Settings &rarr; Environment Variables
            and redeploy.
          </p>
        </div>
      </div>
    </div>
  );
}
