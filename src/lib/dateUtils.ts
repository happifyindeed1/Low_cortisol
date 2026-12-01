import { DAYS_OF_WEEK, type DayOfWeek } from '../types/timetable';

export const DAY_SHORT_LABELS: Record<DayOfWeek, string> = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
};

export interface WeekDayOption {
  day: DayOfWeek;
  shortLabel: string;
  dateString: string;
  dayOfMonth: number;
  displayDate: string;
  isToday: boolean;
}

export function normalizeDayOfWeek(raw: string): DayOfWeek | null {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;

  for (const day of DAYS_OF_WEEK) {
    if (
      day.toLowerCase() === cleaned ||
      DAY_SHORT_LABELS[day].toLowerCase() === cleaned ||
      day.toLowerCase().startsWith(cleaned.slice(0, 3))
    ) {
      return day;
    }
  }
  return null;
}

export function getLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDefaultDayOfWeek(now: Date = new Date()): DayOfWeek {
  const jsDay = now.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  if (jsDay >= 1 && jsDay <= 6) {
    return DAYS_OF_WEEK[jsDay - 1];
  }
  return 'Monday';
}

export function getWeekDaysWithDates(now: Date = new Date()): WeekDayOption[] {
  const todayString = getLocalDateString(now);
  const jsDay = now.getDay();
  // Anchor on Monday of the current week, or upcoming Monday when today is Sunday
  const offsetToMonday = jsDay === 0 ? 1 : 1 - jsDay;

  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetToMonday);

  return DAYS_OF_WEEK.map((day, index) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
    const dateString = getLocalDateString(date);
    const monthDay = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });

    return {
      day,
      shortLabel: DAY_SHORT_LABELS[day],
      dateString,
      dayOfMonth: date.getDate(),
      displayDate: `${day}, ${monthDay}`,
      isToday: dateString === todayString,
    };
  });
}

export function formatTime(timeStr: string): string {
  const parts = timeStr.split(':');
  if (parts.length < 2) return timeStr;
  const hour24 = Number(parts[0]);
  const minute = Number(parts[1]);
  if (Number.isNaN(hour24) || Number.isNaN(minute)) return timeStr;

  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

export function formatTimeRange(startTime: string, endTime: string): string {
  return `${formatTime(startTime)} – ${formatTime(endTime)}`;
}

export function getDefaultDeadlineLocalValue(now: Date = new Date()): string {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return `${getLocalDateString(tomorrow)}T23:59`;
}

export function formatLocalDueDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  return date.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function isoToDateTimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return getDefaultDeadlineLocalValue();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function formatTimeLeft(rawHoursLeft: number): string {
  if (rawHoursLeft <= 0) return 'Overdue';
  if (rawHoursLeft < 1) {
    const mins = Math.max(1, Math.round(rawHoursLeft * 60));
    return `Due in ${mins}m`;
  }
  if (rawHoursLeft < 24) {
    const hrs = Math.round(rawHoursLeft);
    return hrs >= 24 ? 'Due in 1d' : `Due in ${hrs}h`;
  }
  const days = Math.round(rawHoursLeft / 24);
  return `Due in ${days}d`;
}

export function formatHoursChip(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  return `${rounded}h`;
}

export function formatLogDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateStr;
  }
  const [year, month, day] = parts;
  const localDate = new Date(year, month - 1, day);
  if (Number.isNaN(localDate.getTime())) {
    return dateStr;
  }
  return localDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
