import { describe, expect, it } from 'vitest';
import type { DoseLog, Medicine } from '../../db/types';
import { combineLocalDateAndTime } from '../date';
import { buildWeeklyReport } from '../report';

describe('buildWeeklyReport', () => {
  // Sunday 2026-12-06 at 18:00 local time
  const now = new Date(2026, 11, 6, 18, 0, 0, 0);

  it('returns null adherencePercent when there are no counted doses', () => {
    const report = buildWeeklyReport([], [], now);
    expect(report.days).toHaveLength(7);
    expect(report.countedDoses).toBe(0);
    expect(report.adherencePercent).toBeNull();
    expect(report.missedDoses).toHaveLength(0);
  });

  it('computes adherence math and excludes skipped doses from percentage', () => {
    const medicine: Medicine = {
      id: 1,
      name: 'Metformin',
      dosage: '500mg',
      times: ['08:00'],
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startDate: '2026-12-04', // Dec 4, Dec 5, Dec 6 (3 days)
    };

    const logs: DoseLog[] = [
      {
        id: 1,
        medicineId: 1,
        scheduledAt: combineLocalDateAndTime(
          '2026-12-04',
          '08:00',
        ).toISOString(),
        status: 'taken',
        takenAt: combineLocalDateAndTime('2026-12-04', '08:05').toISOString(),
      },
      {
        id: 2,
        medicineId: 1,
        scheduledAt: combineLocalDateAndTime(
          '2026-12-05',
          '08:00',
        ).toISOString(),
        status: 'skipped',
        takenAt: combineLocalDateAndTime('2026-12-05', '08:10').toISOString(),
      },
      {
        id: 3,
        medicineId: 1,
        scheduledAt: combineLocalDateAndTime(
          '2026-12-06',
          '08:00',
        ).toISOString(),
        status: 'pending', // >2h past 08:00 at 18:00 -> missed
      },
    ];

    const report = buildWeeklyReport([medicine], logs, now);

    // 1 taken, 1 missed, 1 skipped => 1 / (1 + 1) = 50%
    expect(report.totalTaken).toBe(1);
    expect(report.totalMissed).toBe(1);
    expect(report.totalSkipped).toBe(1);
    expect(report.countedDoses).toBe(2);
    expect(report.adherencePercent).toBe(50);
    expect(report.missedDoses).toHaveLength(1);
    expect(report.missedDoses[0].medicineName).toBe('Metformin');
  });

  it('respects startDate, endDate, and daysOfWeek and counts unlogged past doses as missed', () => {
    const medicine: Medicine = {
      id: 2,
      name: 'Vitamin D',
      dosage: '1000 IU',
      times: ['09:00', '21:00'], // 21:00 today is still in the future at 18:00!
      daysOfWeek: [5, 6, 0], // Fri (Dec 4), Sat (Dec 5), Sun (Dec 6)
      startDate: '2026-12-05', // Ignores Dec 4
      endDate: '2026-12-06',
    };

    // No DoseLog rows at all:
    // Dec 5 (Sat): 09:00 and 21:00 -> both >2h ago -> 2 missed
    // Dec 6 (Sun): 09:00 -> >2h ago -> 1 missed; 21:00 -> future/pending -> not missed
    const report = buildWeeklyReport([medicine], [], now);

    expect(report.totalTaken).toBe(0);
    expect(report.totalMissed).toBe(3);
    expect(report.adherencePercent).toBe(0);
    // Newest first: Dec 6 09:00, then Dec 5 21:00, then Dec 5 09:00
    expect(report.missedDoses).toHaveLength(3);
    expect(
      new Date(report.missedDoses[0].scheduledAt).getTime(),
    ).toBeGreaterThan(new Date(report.missedDoses[1].scheduledAt).getTime());
  });
});
