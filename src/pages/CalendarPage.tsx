import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronRight,
  Clock,
  Loader2,
  MapPin,
  Settings,
} from 'lucide-react';
import { ClassDetailDrawer } from '../components/ClassDetailDrawer';
import { GoogleCalendarView } from '../components/GoogleCalendarView';
import {
  formatTimeRange,
  getDefaultDayOfWeek,
  getWeekDaysWithDates,
} from '../lib/dateUtils';
import { fetchClassesForDay, fetchClassLogsForDate } from '../lib/timetable';
import type { ClassItem, ClassLogItem, DayOfWeek } from '../types/timetable';

interface CalendarPageProps {
  userId: string;
  onOpenSettings: () => void;
}

type CalendarViewMode = 'schedule' | 'google';

export function CalendarPage({ userId, onOpenSettings }: CalendarPageProps) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('schedule');
  const weekDays = useMemo(() => getWeekDaysWithDates(), []);
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() =>
    getDefaultDayOfWeek()
  );

  const selectedDayMeta = useMemo(
    () => weekDays.find((d) => d.day === selectedDay) ?? weekDays[0],
    [weekDays, selectedDay]
  );

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [logsByClassId, setLogsByClassId] = useState<Record<string, ClassLogItem>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeClass, setActiveClass] = useState<ClassItem | null>(null);

  const loadDaySchedule = useCallback(async () => {
    setLoading(true);
    setError(null);

    const [classesResult, logsResult] = await Promise.all([
      fetchClassesForDay(userId, selectedDay),
      fetchClassLogsForDate(userId, selectedDayMeta.dateString),
    ]);

    if (classesResult.error) {
      setError(classesResult.error);
      setLoading(false);
      return;
    }

    if (logsResult.error) {
      setError(logsResult.error);
      setLoading(false);
      return;
    }

    const mappedLogs: Record<string, ClassLogItem> = {};
    for (const log of logsResult.data) {
      if (!mappedLogs[log.class_id]) {
        mappedLogs[log.class_id] = log;
      }
    }

    setClasses(classesResult.data);
    setLogsByClassId(mappedLogs);
    setLoading(false);
  }, [userId, selectedDay, selectedDayMeta.dateString]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      fetchClassesForDay(userId, selectedDay),
      fetchClassLogsForDate(userId, selectedDayMeta.dateString),
    ])
      .then(([classesResult, logsResult]) => {
        if (!active) return;

        if (classesResult.error) {
          setError(classesResult.error);
          setLoading(false);
          return;
        }
        if (logsResult.error) {
          setError(logsResult.error);
          setLoading(false);
          return;
        }

        const mappedLogs: Record<string, ClassLogItem> = {};
        for (const log of logsResult.data) {
          if (!mappedLogs[log.class_id]) {
            mappedLogs[log.class_id] = log;
          }
        }

        setClasses(classesResult.data);
        setLogsByClassId(mappedLogs);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('Could not load classes. Please try again.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, selectedDay, selectedDayMeta.dateString]);

  const handleLogSaved = (savedLog: ClassLogItem) => {
    setLogsByClassId((prev) => ({
      ...prev,
      [savedLog.class_id]: savedLog,
    }));
  };

  return (
    <section aria-label="Calendar" className="space-y-4">
      {/* Top dual-calendar segmented toggle */}
      <div
        className="grid grid-cols-2 rounded-2xl border border-slate-200/80 bg-white p-1 shadow-xs"
        role="tablist"
        aria-label="Calendar view mode"
      >
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'schedule'}
          onClick={() => setViewMode('schedule')}
          className={`min-h-[42px] rounded-xl px-3 text-xs font-semibold transition-colors ${
            viewMode === 'schedule'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Class Schedule
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'google'}
          onClick={() => setViewMode('google')}
          className={`min-h-[42px] rounded-xl px-3 text-xs font-semibold transition-colors ${
            viewMode === 'google'
              ? 'bg-teal-700 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Google Calendar
        </button>
      </div>

      {viewMode === 'google' ? (
        <GoogleCalendarView userId={userId} />
      ) : (
        <>
          {/* Mon-Sat compact day selector */}
      <div
        className="grid grid-cols-6 gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs"
        role="tablist"
        aria-label="Select day of week"
      >
        {weekDays.map((option) => {
          const isSelected = option.day === selectedDay;
          return (
            <button
              key={option.day}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedDay(option.day)}
              className={`relative flex min-h-[54px] flex-col items-center justify-center rounded-xl px-1 py-1.5 transition-colors ${
                isSelected
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span
                className={`text-[11px] font-medium ${
                  isSelected ? 'text-teal-100' : 'text-slate-400'
                }`}
              >
                {option.shortLabel}
              </span>
              <span className="mt-0.5 text-sm font-semibold">
                {option.dayOfMonth}
              </span>
              {option.isToday && (
                <span
                  aria-label="Today"
                  className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                    isSelected ? 'bg-teal-200' : 'bg-teal-600'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Selected date summary */}
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            {selectedDayMeta.displayDate}
          </h2>
          {selectedDayMeta.isToday && (
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700">
              Today
            </span>
          )}
        </div>
        {!loading && !error && (
          <span className="text-xs text-slate-500">
            {classes.length} {classes.length === 1 ? 'class' : 'classes'}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200/80 bg-white py-12 shadow-xs">
          <Loader2
            className="h-6 w-6 animate-spin text-teal-700"
            aria-label="Loading classes"
          />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="flex-1">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => void loadDaySchedule()}
                className="mt-2 font-medium text-rose-700 underline"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      ) : classes.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <CalendarIcon className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">
            No classes scheduled for {selectedDay}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Add your weekly timetable in Settings to see your classes here.
          </p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-100/70"
          >
            <Settings className="h-4 w-4" />
            <span>Go to Settings</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {classes.map((item) => {
            const hasLog = Boolean(logsByClassId[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveClass(item)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-xs transition-colors hover:border-teal-300 hover:bg-slate-50/40 active:bg-slate-100/60"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
                      <Clock className="h-3.5 w-3.5" />
                      {formatTimeRange(item.start_time, item.end_time)}
                    </span>
                    {hasLog && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Logged
                      </span>
                    )}
                  </div>

                  <p className="mt-1 truncate text-base font-semibold text-slate-900">
                    {item.name}
                  </p>

                  {item.room && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      <span className="truncate">{item.room}</span>
                    </p>
                  )}
                </div>

                <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" />
              </button>
            );
          })}
        </div>
      )}

      {activeClass && (
        <ClassDetailDrawer
          classItem={activeClass}
          userId={userId}
          logDate={selectedDayMeta.dateString}
          displayDate={selectedDayMeta.displayDate}
          existingLog={logsByClassId[activeClass.id] ?? null}
          onClose={() => setActiveClass(null)}
          onLogSaved={handleLogSaved}
        />
      )}
        </>
      )}
    </section>
  );
}
