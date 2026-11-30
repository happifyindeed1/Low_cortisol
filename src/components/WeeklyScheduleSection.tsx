import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  createClass,
  deleteClass,
  fetchAllClasses,
} from '../lib/timetable';
import { formatTimeRange, normalizeDayOfWeek } from '../lib/dateUtils';
import {
  DAYS_OF_WEEK,
  type ClassItem,
  type DayOfWeek,
} from '../types/timetable';

interface WeeklyScheduleSectionProps {
  userId: string;
}

export function WeeklyScheduleSection({ userId }: WeeklyScheduleSectionProps) {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [subjectName, setSubjectName] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>('Monday');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [room, setRoom] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formWarning, setFormWarning] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadClasses = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const { data, error } = await fetchAllClasses(userId);
    if (error) {
      setLoadError(error);
    } else {
      setClasses(data);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  const groupedClasses = useMemo(() => {
    const groups: Record<DayOfWeek, ClassItem[]> = {
      Monday: [],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: [],
    };

    for (const item of classes) {
      const normalized = normalizeDayOfWeek(item.day_of_week);
      if (normalized) {
        groups[normalized].push(item);
      }
    }

    for (const day of DAYS_OF_WEEK) {
      groups[day].sort((a, b) => a.start_time.localeCompare(b.start_time));
    }

    return groups;
  }, [classes]);

  const handleAddClass = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedName = subjectName.trim();
    if (!trimmedName) {
      setFormError('Please enter a subject name.');
      return;
    }
    if (!startTime || !endTime) {
      setFormError('Please select both start and end times.');
      return;
    }
    if (endTime <= startTime) {
      setFormError('End time must be after start time.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setFormWarning(null);
    setFormSuccess(null);

    const { data, error, warning } = await createClass(userId, {
      name: trimmedName,
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
      room: room.trim() || undefined,
    });

    if (error) {
      setFormError(error);
    } else if (data) {
      setClasses((prev) => [...prev, data]);
      setSubjectName('');
      setRoom('');
      setFormSuccess(`Added ${data.name} on ${dayOfWeek}.`);
      if (warning) {
        setFormWarning(warning);
      }
    }

    setSubmitting(false);
  };

  const handleDeleteClass = async (item: ClassItem) => {
    if (deletingId) return;
    setDeletingId(item.id);
    setLoadError(null);

    const { error } = await deleteClass(userId, item.id);
    if (error) {
      setLoadError(error);
    } else {
      setClasses((prev) => prev.filter((c) => c.id !== item.id));
    }

    setDeletingId(null);
  };

  const hasAnyClasses = classes.length > 0;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <CalendarDays className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-slate-900">
            Weekly Class Schedule
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            Add your recurring Mon–Sat classes to track daily notes and quick
            deadlines.
          </p>
        </div>
      </div>

      <form onSubmit={handleAddClass} className="mt-4 space-y-3" noValidate>
        <div>
          <label
            htmlFor="class-subject"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Subject Name
          </label>
          <input
            id="class-subject"
            type="text"
            required
            disabled={submitting}
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            placeholder="e.g., Data Structures"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label
              htmlFor="class-day"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Day of Week
            </label>
            <select
              id="class-day"
              disabled={submitting}
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            >
              {DAYS_OF_WEEK.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="class-room"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Location / Room{' '}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="class-room"
              type="text"
              disabled={submitting}
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g., Room 204"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <label
              htmlFor="class-start"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Start Time
            </label>
            <input
              id="class-start"
              type="time"
              required
              disabled={submitting}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="min-h-[44px] w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="class-end"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              End Time
            </label>
            <input
              id="class-end"
              type="time"
              required
              disabled={submitting}
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="min-h-[44px] w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:opacity-60"
            />
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{formError}</span>
          </div>
        )}

        {formWarning && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{formWarning}</span>
          </div>
        )}

        {formSuccess && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{formSuccess}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-teal-800 active:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>{submitting ? 'Saving class...' : 'Add Class'}</span>
        </button>
      </form>

      <div className="mt-6 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Saved Classes
          </p>
          {hasAnyClasses && (
            <span className="text-xs text-slate-500">
              {classes.length} {classes.length === 1 ? 'class' : 'classes'}
            </span>
          )}
        </div>

        {loadError && (
          <div
            role="alert"
            className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
          >
            <span className="min-w-0 flex-1">{loadError}</span>
            <button
              type="button"
              onClick={() => void loadClasses()}
              className="shrink-0 font-medium text-rose-700 underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-6 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : !hasAnyClasses ? (
          <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-4 text-center text-xs text-slate-500">
            No classes added yet. Add your first class above.
          </p>
        ) : (
          <div className="mt-3 space-y-4">
            {DAYS_OF_WEEK.map((day) => {
              const items = groupedClasses[day];
              if (items.length === 0) return null;

              return (
                <div key={day}>
                  <h3 className="mb-1.5 text-xs font-semibold text-slate-600">
                    {day}
                  </h3>
                  <ul className="space-y-2">
                    {items.map((item) => {
                      const isDeleting = deletingId === item.id;
                      return (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {item.name}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-slate-400" />
                                {formatTimeRange(item.start_time, item.end_time)}
                              </span>
                              {item.room && (
                                <span className="inline-flex items-center gap-1 truncate">
                                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                  {item.room}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleDeleteClass(item)}
                            disabled={isDeleting}
                            aria-label={`Delete ${item.name}`}
                            title="Delete class"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 active:bg-rose-100 disabled:opacity-50"
                          >
                            {isDeleting ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
