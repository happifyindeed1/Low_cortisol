import { Calendar } from 'lucide-react';

export function CalendarPage() {
  return (
    <section aria-label="Calendar" className="space-y-4">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <Calendar className="h-5 w-5" />
        </div>
        <h2 className="text-base font-semibold text-slate-900">
          Class &amp; Schedule Calendar
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Your weekly timetable and upcoming academic schedule will appear here.
        </p>
      </div>
    </section>
  );
}
