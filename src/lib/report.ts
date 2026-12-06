import type { DoseLog, DoseStatus, Medicine } from '../db/types';
import { formatTimeDisplay, toLocalDateKey } from './date';
import {
  generateDoseEntriesForDate,
  getEffectiveDoseStatus,
  MISSED_THRESHOLD_MS,
} from './schedule';

export interface DailyReportRow {
  dateKey: string;
  dayLabel: string;
  fullDateLabel: string;
  taken: number;
  missed: number;
  skipped: number;
}

export interface MissedDoseItem {
  key: string;
  medicineName: string;
  dosage: string;
  scheduledAt: string;
  dateLabel: string;
  timeLabel: string;
}

export interface WeeklyReport {
  days: DailyReportRow[];
  totalTaken: number;
  totalMissed: number;
  totalSkipped: number;
  countedDoses: number;
  adherencePercent: number | null;
  missedDoses: MissedDoseItem[];
}

/**
 * Computes the last 7 days (including today) adherence report purely in memory
 * by merging expected scheduled doses with recorded DoseLogs.
 */
export function buildWeeklyReport(
  medicines: Medicine[],
  logs: DoseLog[],
  now: Date = new Date(),
): WeeklyReport {
  const medicinesById = new Map<number, Medicine>();
  for (const med of medicines) {
    if (med.id !== undefined) {
      medicinesById.set(med.id, med);
    }
  }

  const logsByKey = new Map<string, DoseLog>();
  for (const log of logs) {
    logsByKey.set(`${log.medicineId}::${log.scheduledAt}`, log);
  }

  const days: DailyReportRow[] = [];
  const missedDoses: MissedDoseItem[] = [];
  let totalTaken = 0;
  let totalMissed = 0;
  let totalSkipped = 0;

  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - offset,
      12,
      0,
      0,
      0,
    );
    const dateKey = toLocalDateKey(dayDate);
    const dayLabel = dayDate.toLocaleDateString(undefined, {
      weekday: 'short',
    });
    const fullDateLabel = dayDate.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });

    const expectedEntries = generateDoseEntriesForDate(medicines, dayDate);

    let taken = 0;
    let missed = 0;
    let skipped = 0;

    for (const entry of expectedEntries) {
      const medicine = medicinesById.get(entry.medicineId);
      if (!medicine) continue;

      const existingLog = logsByKey.get(
        `${entry.medicineId}::${entry.scheduledAt}`,
      );

      let effectiveStatus: DoseStatus;
      if (existingLog) {
        effectiveStatus = getEffectiveDoseStatus(existingLog, now);
      } else {
        const scheduledMs = new Date(entry.scheduledAt).getTime();
        effectiveStatus =
          now.getTime() - scheduledMs > MISSED_THRESHOLD_MS
            ? 'missed'
            : 'pending';
      }

      if (effectiveStatus === 'taken') {
        taken += 1;
      } else if (effectiveStatus === 'missed') {
        missed += 1;
        missedDoses.push({
          key: `${entry.medicineId}::${entry.scheduledAt}`,
          medicineName: medicine.name,
          dosage: medicine.dosage,
          scheduledAt: entry.scheduledAt,
          dateLabel: fullDateLabel,
          timeLabel: formatTimeDisplay(entry.scheduledAt),
        });
      } else if (effectiveStatus === 'skipped') {
        skipped += 1;
      }
    }

    days.push({
      dateKey,
      dayLabel,
      fullDateLabel,
      taken,
      missed,
      skipped,
    });

    totalTaken += taken;
    totalMissed += missed;
    totalSkipped += skipped;
  }

  missedDoses.sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt));

  const countedDoses = totalTaken + totalMissed;
  const adherencePercent =
    countedDoses > 0 ? Math.round((totalTaken / countedDoses) * 100) : null;

  return {
    days,
    totalTaken,
    totalMissed,
    totalSkipped,
    countedDoses,
    adherencePercent,
    missedDoses,
  };
}
