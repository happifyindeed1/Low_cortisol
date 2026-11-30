import { Clock } from 'lucide-react';

export function DeadlinesPage() {
  return (
    <section aria-label="Deadlines" className="space-y-4">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <Clock className="h-5 w-5" />
        </div>
        <h2 className="text-base font-semibold text-slate-900">
          Upcoming Deadlines
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Assignments, exams, and key submission dates will be tracked calmly
          here.
        </p>
      </div>
    </section>
  );
}
