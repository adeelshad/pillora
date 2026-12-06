import { describe, expect, it } from 'vitest';
import type { DoseLog } from '../../db/types';
import { combineLocalDateAndTime } from '../date';
import { isDoseDueForReminder } from '../reminders';
import { MISSED_THRESHOLD_MS } from '../schedule';

describe('isDoseDueForReminder', () => {
  const dateKey = '2026-12-07';
  const scheduledDate = combineLocalDateAndTime(dateKey, '08:00');

  const basePendingLog: DoseLog = {
    id: 1,
    medicineId: 1,
    scheduledAt: scheduledDate.toISOString(),
    status: 'pending',
  };

  it('returns false before the scheduled time', () => {
    const before = new Date(scheduledDate.getTime() - 60_000);
    expect(isDoseDueForReminder(basePendingLog, before)).toBe(false);
  });

  it('returns true at scheduled time and within 2 hours when not yet reminded', () => {
    const atTime = new Date(scheduledDate.getTime());
    const thirtyMinsLater = new Date(scheduledDate.getTime() + 30 * 60_000);
    const atTwoHours = new Date(scheduledDate.getTime() + MISSED_THRESHOLD_MS);

    expect(isDoseDueForReminder(basePendingLog, atTime)).toBe(true);
    expect(isDoseDueForReminder(basePendingLog, thirtyMinsLater)).toBe(true);
    expect(isDoseDueForReminder(basePendingLog, atTwoHours)).toBe(true);
  });

  it('returns false if more than 2 hours have passed', () => {
    const overTwoHours = new Date(
      scheduledDate.getTime() + MISSED_THRESHOLD_MS + 1,
    );
    expect(isDoseDueForReminder(basePendingLog, overTwoHours)).toBe(false);
  });

  it('returns false if already reminded', () => {
    const remindedLog: DoseLog = {
      ...basePendingLog,
      remindedAt: scheduledDate.toISOString(),
    };
    const tenMinsLater = new Date(scheduledDate.getTime() + 10 * 60_000);
    expect(isDoseDueForReminder(remindedLog, tenMinsLater)).toBe(false);
  });

  it('returns false if dose is already taken or skipped', () => {
    const tenMinsLater = new Date(scheduledDate.getTime() + 10 * 60_000);
    expect(
      isDoseDueForReminder(
        {
          ...basePendingLog,
          status: 'taken',
          takenAt: tenMinsLater.toISOString(),
        },
        tenMinsLater,
      ),
    ).toBe(false);
    expect(
      isDoseDueForReminder(
        {
          ...basePendingLog,
          status: 'skipped',
          takenAt: tenMinsLater.toISOString(),
        },
        tenMinsLater,
      ),
    ).toBe(false);
  });
});
