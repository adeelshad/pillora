import { db, type PilloraDatabase } from '../db/database';
import type { DoseLog, DoseStatus, Medicine } from '../db/types';
import {
  combineLocalDateAndTime,
  getLocalDayBoundsIso,
  toLocalDateKey,
} from './date';

export const MISSED_THRESHOLD_MS = 2 * 60 * 60 * 1000;

export interface ScheduledDoseEntry {
  medicineId: number;
  scheduledAt: string;
}

/**
 * Checks whether a medicine is scheduled to be taken on the given local calendar date.
 */
export function isMedicineActiveOnDate(
  medicine: Medicine,
  date: Date,
): boolean {
  const dayOfWeek = date.getDay();
  if (!medicine.daysOfWeek.includes(dayOfWeek)) {
    return false;
  }

  const dateKey = toLocalDateKey(date);
  if (dateKey < medicine.startDate) {
    return false;
  }
  if (medicine.endDate && dateKey > medicine.endDate) {
    return false;
  }

  return true;
}

/**
 * Generates sorted dose entries for all active medicines on the given local date.
 */
export function generateDoseEntriesForDate(
  medicines: Medicine[],
  date: Date,
): ScheduledDoseEntry[] {
  const dateKey = toLocalDateKey(date);
  const entries: ScheduledDoseEntry[] = [];
  const seen = new Set<string>();

  for (const medicine of medicines) {
    if (medicine.id === undefined) continue;
    if (!isMedicineActiveOnDate(medicine, date)) continue;

    for (const time of medicine.times) {
      const scheduledAt = combineLocalDateAndTime(dateKey, time).toISOString();
      const dedupeKey = `${medicine.id}::${scheduledAt}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      entries.push({ medicineId: medicine.id, scheduledAt });
    }
  }

  entries.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  return entries;
}

/**
 * Ensures DoseLog rows exist for all active medicines on the given date without creating duplicates.
 */
export async function ensureDoseLogsForDate(
  date: Date = new Date(),
  database: PilloraDatabase = db,
): Promise<DoseLog[]> {
  const { startIso, endIso } = getLocalDayBoundsIso(date);

  return database.transaction(
    'rw',
    database.medicines,
    database.doseLogs,
    async () => {
      const medicines = await database.medicines.toArray();
      const expectedEntries = generateDoseEntriesForDate(medicines, date);

      const existingLogs = await database.doseLogs
        .where('scheduledAt')
        .between(startIso, endIso, true, true)
        .toArray();

      const existingKeys = new Set(
        existingLogs.map((log) => `${log.medicineId}::${log.scheduledAt}`),
      );

      const missingLogs: DoseLog[] = expectedEntries
        .filter(
          (entry) =>
            !existingKeys.has(`${entry.medicineId}::${entry.scheduledAt}`),
        )
        .map((entry) => ({
          medicineId: entry.medicineId,
          scheduledAt: entry.scheduledAt,
          status: 'pending',
        }));

      if (missingLogs.length > 0) {
        await database.doseLogs.bulkAdd(missingLogs);
      }

      return database.doseLogs
        .where('scheduledAt')
        .between(startIso, endIso, true, true)
        .sortBy('scheduledAt');
    },
  );
}

/**
 * Returns the effective status of a dose log.
 * A dose still pending more than 2 hours after its scheduled time is treated as "missed".
 */
export function getEffectiveDoseStatus(
  log: DoseLog,
  now: Date = new Date(),
): DoseStatus {
  if (log.status !== 'pending') {
    return log.status;
  }

  const scheduledMs = new Date(log.scheduledAt).getTime();
  if (now.getTime() - scheduledMs > MISSED_THRESHOLD_MS) {
    return 'missed';
  }

  return 'pending';
}
