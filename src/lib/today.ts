import type { DoseLog, DoseStatus, Medicine } from '../db/types';
import { getTimePeriod, type TimePeriod } from './date';
import { getEffectiveDoseStatus } from './schedule';

export interface EnrichedDose {
  log: DoseLog;
  medicine: Medicine;
  effectiveStatus: DoseStatus;
  period: TimePeriod;
}

export interface TodayDosesSummary {
  grouped: Record<TimePeriod, EnrichedDose[]>;
  nextPending: EnrichedDose | null;
  takenCount: number;
  totalCount: number;
}

/**
 * Combines today's DoseLogs with their Medicines, computes effective status,
 * groups by Morning / Afternoon / Evening sorted by time, and finds the next pending dose.
 */
export function summarizeTodayDoses(
  logs: DoseLog[],
  medicinesById: ReadonlyMap<number, Medicine>,
  now: Date = new Date(),
): TodayDosesSummary {
  const grouped: Record<TimePeriod, EnrichedDose[]> = {
    morning: [],
    afternoon: [],
    evening: [],
  };

  const sortedLogs = [...logs].sort((a, b) =>
    a.scheduledAt.localeCompare(b.scheduledAt),
  );

  let nextPending: EnrichedDose | null = null;
  let takenCount = 0;
  let totalCount = 0;

  for (const log of sortedLogs) {
    const medicine = medicinesById.get(log.medicineId);
    if (!medicine) continue;

    const scheduledDate = new Date(log.scheduledAt);
    const effectiveStatus = getEffectiveDoseStatus(log, now);
    const period = getTimePeriod(scheduledDate);

    const enriched: EnrichedDose = {
      log,
      medicine,
      effectiveStatus,
      period,
    };

    grouped[period].push(enriched);
    totalCount += 1;

    if (effectiveStatus === 'taken') {
      takenCount += 1;
    } else if (effectiveStatus === 'pending' && nextPending === null) {
      nextPending = enriched;
    }
  }

  return {
    grouped,
    nextPending,
    takenCount,
    totalCount,
  };
}

/**
 * Formats the friendly daily progress summary.
 */
export function formatTodayProgressText(
  takenCount: number,
  totalCount: number,
): string {
  const doseWord = totalCount === 1 ? 'dose' : 'doses';
  return `${takenCount} of ${totalCount} ${doseWord} taken today`;
}
