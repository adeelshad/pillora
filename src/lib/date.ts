export type TimePeriod = 'morning' | 'afternoon' | 'evening';

/**
 * Formats a Date as a local "YYYY-MM-DD" key without UTC shift.
 */
export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Combines a local "YYYY-MM-DD" date key and "HH:MM" 24-hour time into a local Date.
 */
export function combineLocalDateAndTime(
  dateKey: string,
  timeHHMM: string,
): Date {
  const [yearStr, monthStr, dayStr] = dateKey.split('-');
  const [hourStr, minuteStr] = timeHHMM.split(':');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const hours = Number(hourStr);
  const minutes = Number(minuteStr);

  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

/**
 * Formats an ISO timestamp or "HH:MM" string into a friendly 12-hour time label.
 */
export function formatTimeDisplay(isoOrHHMM: string): string {
  const date = isoOrHHMM.includes('T')
    ? new Date(isoOrHHMM)
    : combineLocalDateAndTime(toLocalDateKey(new Date()), isoOrHHMM);

  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Groups a date-time into Morning (<12:00), Afternoon (12:00-16:59), or Evening (>=17:00).
 */
export function getTimePeriod(date: Date): TimePeriod {
  const hour = date.getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

/**
 * Returns local start and end ISO bounds for a given calendar date.
 */
export function getLocalDayBoundsIso(date: Date): {
  startIso: string;
  endIso: string;
} {
  const start = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    0,
    0,
    0,
    0,
  );
  const end = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999,
  );
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}
