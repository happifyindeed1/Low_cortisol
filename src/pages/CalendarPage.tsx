import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import { ClassDetailDrawer } from '../components/ClassDetailDrawer';
import { ClassLogHistorySection } from '../components/ClassLogHistorySection';
import { ClassLogModal } from '../components/ClassLogModal';
import { GoogleCalendarView } from '../components/GoogleCalendarView';
import {
  formatTimeRange,
  getDefaultDayOfWeek,
  getLocalDateString,
  getWeekDaysWithDates,
  normalizeDayOfWeek,
} from '../lib/dateUtils';
import {
  deleteClassLog,
  fetchAllClasses,
  fetchAllClassLogs,
} from '../lib/timetable';
import type { ClassItem, ClassLogItem, DayOfWeek } from '../types/timetable';

interface CalendarPageProps {
  userId: string;
  onOpenSettings: () => void;
}

type CalendarViewMode = 'schedule' | 'google';

interface ToastState {
  kind: 'success' | 'error';
  message: string;
}

export function CalendarPage({ userId, onOpenSettings }: CalendarPageProps) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('schedule');
  const weekDays = useMemo(() => getWeekDaysWithDates(), []);
  const todayDateString = useMemo(() => getLocalDateString(new Date()), []);
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() =>
    getDefaultDayOfWeek()
  );

  const selectedDayMeta = useMemo(
    () => weekDays.find((d) => d.day === selectedDay) ?? weekDays[0],
    [weekDays, selectedDay]
  );

  const [allClasses, setAllClasses] = useState<ClassItem[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [classesError, setClassesError] = useState<string | null>(null);

  const [allLogs, setAllLogs] = useState<ClassLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [logsError, setLogsError] = useState<string | null>(null);
  const [deletingLogId, setDeletingLogId] = useState<string | null>(null);

  const [activeDrawerClass, setActiveDrawerClass] = useState<ClassItem | null>(
    null
  );
  const [logModalTarget, setLogModalTarget] = useState<{
    classItem: ClassItem;
    initialLog: ClassLogItem | null;
  } | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback(
    (kind: ToastState['kind'], message: string) => {
      setToast({ kind, message });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadScheduleAndLogs = useCallback(async () => {
    setLoadingClasses(true);
    setLoadingLogs(true);
    setClassesError(null);
    setLogsError(null);

    const [classesResult, logsResult] = await Promise.all([
      fetchAllClasses(userId),
      fetchAllClassLogs(userId),
    ]);

    if (classesResult.error) {
      setClassesError(classesResult.error);
    } else {
      setAllClasses(classesResult.data);
    }
    setLoadingClasses(false);

    if (logsResult.error) {
      setLogsError(logsResult.error);
    } else {
      setAllLogs(logsResult.data);
    }
    setLoadingLogs(false);
  }, [userId]);

  const reloadLogsOnly = useCallback(async () => {
    setLoadingLogs(true);
    setLogsError(null);

    const { data, error } = await fetchAllClassLogs(userId);
    if (error) {
      setLogsError(error);
    } else {
      setAllLogs(data);
    }
    setLoadingLogs(false);
  }, [userId]);

  useEffect(() => {
    let active = true;
    setLoadingClasses(true);
    setLoadingLogs(true);
    setClassesError(null);
    setLogsError(null);

    Promise.all([fetchAllClasses(userId), fetchAllClassLogs(userId)])
      .then(([classesResult, logsResult]) => {
        if (!active) return;

        if (classesResult.error) {
          setClassesError(classesResult.error);
        } else {
          setAllClasses(classesResult.data);
        }
        setLoadingClasses(false);

        if (logsResult.error) {
          setLogsError(logsResult.error);
        } else {
          setAllLogs(logsResult.data);
        }
        setLoadingLogs(false);
      })
      .catch(() => {
        if (!active) return;
        setClassesError('Could not load classes. Please try again.');
        setLogsError('Could not load class logs. Please try again.');
        setLoadingClasses(false);
        setLoadingLogs(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const classesForSelectedDay = useMemo(() => {
    return allClasses
      .filter((item) => normalizeDayOfWeek(item.day_of_week) === selectedDay)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [allClasses, selectedDay]);

  const todayLogsByClassId = useMemo(() => {
    const map: Record<string, ClassLogItem> = {};
    for (const log of allLogs) {
      if (log.log_date === todayDateString && !map[log.class_id]) {
        map[log.class_id] = log;
      }
    }
    return map;
  }, [allLogs, todayDateString]);

  const selectedDateLogsByClassId = useMemo(() => {
    const map: Record<string, ClassLogItem> = {};
    for (const log of allLogs) {
      if (log.log_date === selectedDayMeta.dateString && !map[log.class_id]) {
        map[log.class_id] = log;
      }
    }
    return map;
  }, [allLogs, selectedDayMeta.dateString]);

  const sortLogsDesc = (items: ClassLogItem[]): ClassLogItem[] => {
    return [...items].sort((a, b) => {
      if (a.log_date !== b.log_date) {
        return b.log_date.localeCompare(a.log_date);
      }
      return (b.created_at ?? '').localeCompare(a.created_at ?? '');
    });
  };

  const handleLogSavedFromDrawer = (savedLog: ClassLogItem) => {
    setAllLogs((prev) => {
      const exists = prev.some((row) => row.id === savedLog.id);
      const next = exists
        ? prev.map((row) => (row.id === savedLog.id ? savedLog : row))
        : [savedLog, ...prev];
      return sortLogsDesc(next);
    });
  };

  const handleLogModalSaved = (savedLog: ClassLogItem, wasUpdate: boolean) => {
    setAllLogs((prev) => {
      const exists = prev.some((row) => row.id === savedLog.id);
      const next = exists
        ? prev.map((row) => (row.id === savedLog.id ? savedLog : row))
        : [savedLog, ...prev];
      return sortLogsDesc(next);
    });
    setLogModalTarget(null);
    showToast('success', wasUpdate ? 'Class log updated.' : 'Class log saved.');
  };

  const handleLogModalDeleted = (deletedId: string) => {
    setAllLogs((prev) => prev.filter((row) => row.id !== deletedId));
    setLogModalTarget(null);
    showToast('success', 'Class log deleted.');
  };

  const handleDeleteHistoryLog = async (log: ClassLogItem) => {
    if (deletingLogId) return;
    setDeletingLogId(log.id);
    const { error } = await deleteClassLog(userId, log.id);
    setDeletingLogId(null);

    if (error) {
      showToast('error', `Could not delete log: ${error}`);
      return;
    }

    setAllLogs((prev) => prev.filter((row) => row.id !== log.id));
    showToast('success', 'Class log deleted.');
  };

  const handleEditHistoryLog = (log: ClassLogItem) => {
    const matchedClass = allClasses.find((c) => c.id === log.class_id) ?? {
      id: log.class_id,
      user_id: userId,
      name: 'Class',
      day_of_week: selectedDay,
      start_time: '09:00',
      end_time: '10:00',
    };
    setLogModalTarget({
      classItem: matchedClass,
      initialLog: log,
    });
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
            {!loadingClasses && !classesError && (
              <span className="text-xs text-slate-500">
                {classesForSelectedDay.length}{' '}
                {classesForSelectedDay.length === 1 ? 'class' : 'classes'}
              </span>
            )}
          </div>

          {loadingClasses ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200/80 bg-white py-12 shadow-xs">
              <Loader2
                className="h-6 w-6 animate-spin text-teal-700"
                aria-label="Loading classes"
              />
            </div>
          ) : classesError ? (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div className="flex-1">
                  <p>{classesError}</p>
                  <button
                    type="button"
                    onClick={() => void loadScheduleAndLogs()}
                    className="mt-2 font-medium text-rose-700 underline"
                  >
                    Try again
                  </button>
                </div>
              </div>
            </div>
          ) : classesForSelectedDay.length === 0 ? (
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
              {classesForSelectedDay.map((item) => {
                const todayLog = todayLogsByClassId[item.id] ?? null;
                const isLoggedToday = Boolean(todayLog);

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
                        <Clock className="h-3.5 w-3.5" />
                        {formatTimeRange(item.start_time, item.end_time)}
                      </span>

                      {isLoggedToday && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Logged
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-base font-semibold text-slate-900">
                      {item.name}
                    </p>

                    {item.room && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        <span className="truncate">{item.room}</span>
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setLogModalTarget({
                            classItem: item,
                            initialLog: todayLog,
                          })
                        }
                        className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                          isLoggedToday
                            ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70'
                            : 'bg-teal-700 text-white shadow-xs hover:bg-teal-800 active:bg-teal-900'
                        }`}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>{isLoggedToday ? 'Edit Log' : 'Log Today'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveDrawerClass(item)}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 active:bg-slate-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Deadline</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Recent Class Logs History Section */}
          <ClassLogHistorySection
            logs={allLogs}
            classes={allClasses}
            loading={loadingLogs}
            error={logsError}
            deletingLogId={deletingLogId}
            onRetry={() => void reloadLogsOnly()}
            onEditLog={handleEditHistoryLog}
            onDeleteLog={handleDeleteHistoryLog}
          />

          {activeDrawerClass && (
            <ClassDetailDrawer
              classItem={activeDrawerClass}
              userId={userId}
              logDate={selectedDayMeta.dateString}
              displayDate={selectedDayMeta.displayDate}
              existingLog={
                selectedDateLogsByClassId[activeDrawerClass.id] ?? null
              }
              onClose={() => setActiveDrawerClass(null)}
              onLogSaved={handleLogSavedFromDrawer}
            />
          )}

          {logModalTarget && (
            <ClassLogModal
              userId={userId}
              classItem={logModalTarget.classItem}
              defaultDate={todayDateString}
              existingLogsForClass={allLogs.filter(
                (entry) => entry.class_id === logModalTarget.classItem.id
              )}
              initialLog={logModalTarget.initialLog}
              onClose={() => setLogModalTarget(null)}
              onSaved={handleLogModalSaved}
              onDeleted={handleLogModalDeleted}
              onErrorToast={(msg) => showToast('error', msg)}
            />
          )}
        </>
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
