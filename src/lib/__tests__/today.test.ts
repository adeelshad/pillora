import { describe, expect, it } from 'vitest';
import type { DoseLog, Medicine } from '../../db/types';
import { combineLocalDateAndTime } from '../date';
import { formatTodayProgressText, summarizeTodayDoses } from '../today';

describe('today summary helpers', () => {
  const dateKey = '2026-12-07';

  const medA: Medicine = {
    id: 1,
    name: 'Metformin',
    dosage: '500mg',
    times: ['08:00', '20:00'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    startDate: '2026-12-01',
  };

  const medB: Medicine = {
    id: 2,
    name: 'Vitamin D',
    dosage: '1000 IU',
    times: ['13:00'],
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    startDate: '2026-12-01',
  };

  const medicinesById = new Map<number, Medicine>([
    [1, medA],
    [2, medB],
  ]);

  it('groups doses into morning, afternoon, and evening sorted by time', () => {
    const now = combineLocalDateAndTime(dateKey, '12:30');
    const logs: DoseLog[] = [
      {
        id: 3,
        medicineId: 1,
        scheduledAt: combineLocalDateAndTime(dateKey, '20:00').toISOString(),
        status: 'pending',
      },
      {
        id: 1,
        medicineId: 1,
        scheduledAt: combineLocalDateAndTime(dateKey, '08:00').toISOString(),
        status: 'taken',
        takenAt: combineLocalDateAndTime(dateKey, '08:05').toISOString(),
      },
      {
        id: 2,
        medicineId: 2,
        scheduledAt: combineLocalDateAndTime(dateKey, '13:00').toISOString(),
        status: 'pending',
      },
    ];

    const summary = summarizeTodayDoses(logs, medicinesById, now);

    expect(summary.grouped.morning).toHaveLength(1);
    expect(summary.grouped.afternoon).toHaveLength(1);
    expect(summary.grouped.evening).toHaveLength(1);
    expect(summary.takenCount).toBe(1);
    expect(summary.totalCount).toBe(3);
    expect(summary.nextPending?.log.id).toBe(2);
  });

  it('skips missed doses when picking the next pending dose', () => {
    // 11:30 makes 08:00 pending -> effectiveStatus "missed" (>2h)
    const now = combineLocalDateAndTime(dateKey, '11:30');
    const logs: DoseLog[] = [
      {
        id: 1,
        medicineId: 1,
        scheduledAt: combineLocalDateAndTime(dateKey, '08:00').toISOString(),
        status: 'pending',
      },
      {
        id: 2,
        medicineId: 2,
        scheduledAt: combineLocalDateAndTime(dateKey, '13:00').toISOString(),
        status: 'pending',
      },
    ];

    const summary = summarizeTodayDoses(logs, medicinesById, now);

    expect(summary.grouped.morning[0].effectiveStatus).toBe('missed');
    expect(summary.nextPending?.log.id).toBe(2);
  });

  it('returns null nextPending when all doses are taken or skipped', () => {
    const now = combineLocalDateAndTime(dateKey, '21:00');
    const logs: DoseLog[] = [
      {
        id: 1,
        medicineId: 1,
        scheduledAt: combineLocalDateAndTime(dateKey, '08:00').toISOString(),
        status: 'taken',
        takenAt: combineLocalDateAndTime(dateKey, '08:00').toISOString(),
      },
      {
        id: 2,
        medicineId: 2,
        scheduledAt: combineLocalDateAndTime(dateKey, '13:00').toISOString(),
        status: 'skipped',
        takenAt: combineLocalDateAndTime(dateKey, '13:00').toISOString(),
      },
    ];

    const summary = summarizeTodayDoses(logs, medicinesById, now);

    expect(summary.nextPending).toBeNull();
    expect(summary.takenCount).toBe(1);
    expect(summary.totalCount).toBe(2);
    expect(
      formatTodayProgressText(summary.takenCount, summary.totalCount),
    ).toBe('1 of 2 doses taken today');
  });
});
