import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { PilloraDatabase } from '../../db/database';
import type { DoseLog, Medicine } from '../../db/types';
import { combineLocalDateAndTime, toLocalDateKey } from '../date';
import {
  ensureDoseLogsForDate,
  generateDoseEntriesForDate,
  getEffectiveDoseStatus,
  isMedicineActiveOnDate,
} from '../schedule';

const baseMedicine: Medicine = {
  id: 1,
  name: 'Metformin',
  dosage: '500mg',
  times: ['08:00', '20:00'],
  daysOfWeek: [1, 3, 5], // Mon, Wed, Fri
  startDate: '2026-12-01',
  endDate: '2026-12-10',
};

describe('schedule helpers', () => {
  const dbsToClean: PilloraDatabase[] = [];

  afterEach(async () => {
    for (const database of dbsToClean) {
      await database.delete();
    }
    dbsToClean.length = 0;
  });

  it('filters medicines by daysOfWeek', () => {
    // 2026-12-07 is Monday (day 1), 2026-12-08 is Tuesday (day 2)
    const monday = new Date(2026, 11, 7, 10, 0, 0);
    const tuesday = new Date(2026, 11, 8, 10, 0, 0);

    expect(isMedicineActiveOnDate(baseMedicine, monday)).toBe(true);
    expect(isMedicineActiveOnDate(baseMedicine, tuesday)).toBe(false);
    expect(generateDoseEntriesForDate([baseMedicine], monday)).toHaveLength(2);
    expect(generateDoseEntriesForDate([baseMedicine], tuesday)).toHaveLength(0);
  });

  it('respects inclusive startDate and endDate boundaries', () => {
    const everyDayMed: Medicine = {
      ...baseMedicine,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    };

    const beforeStart = new Date(2026, 10, 30, 9, 0, 0); // 2026-11-30
    const onStart = new Date(2026, 11, 1, 9, 0, 0); // 2026-12-01
    const onEnd = new Date(2026, 11, 10, 9, 0, 0); // 2026-12-10
    const afterEnd = new Date(2026, 11, 11, 9, 0, 0); // 2026-12-11

    expect(isMedicineActiveOnDate(everyDayMed, beforeStart)).toBe(false);
    expect(isMedicineActiveOnDate(everyDayMed, onStart)).toBe(true);
    expect(isMedicineActiveOnDate(everyDayMed, onEnd)).toBe(true);
    expect(isMedicineActiveOnDate(everyDayMed, afterEnd)).toBe(false);
  });

  it('creates missing DoseLog rows without duplicates across repeated runs', async () => {
    const testDb = new PilloraDatabase(`PilloraTest_${Date.now()}`);
    dbsToClean.push(testDb);

    await testDb.medicines.add({
      name: 'Lisinopril',
      dosage: '10mg',
      times: ['08:00', '20:00'],
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startDate: '2026-12-01',
    });

    const targetDate = new Date(2026, 11, 7, 9, 0, 0);
    const firstRun = await ensureDoseLogsForDate(targetDate, testDb);
    const secondRun = await ensureDoseLogsForDate(targetDate, testDb);

    expect(firstRun).toHaveLength(2);
    expect(secondRun).toHaveLength(2);
    expect(await testDb.doseLogs.count()).toBe(2);
  });

  it('marks pending doses older than 2 hours as missed', () => {
    const dateKey = toLocalDateKey(new Date(2026, 11, 7));
    const scheduledDate = combineLocalDateAndTime(dateKey, '08:00');

    const pendingLog: DoseLog = {
      id: 1,
      medicineId: 1,
      scheduledAt: scheduledDate.toISOString(),
      status: 'pending',
    };

    const exactlyTwoHoursLater = new Date(
      scheduledDate.getTime() + 2 * 60 * 60 * 1000,
    );
    const overTwoHoursLater = new Date(
      scheduledDate.getTime() + 2 * 60 * 60 * 1000 + 1,
    );

    expect(getEffectiveDoseStatus(pendingLog, exactlyTwoHoursLater)).toBe(
      'pending',
    );
    expect(getEffectiveDoseStatus(pendingLog, overTwoHoursLater)).toBe(
      'missed',
    );

    const takenLog: DoseLog = {
      ...pendingLog,
      status: 'taken',
      takenAt: scheduledDate.toISOString(),
    };
    expect(getEffectiveDoseStatus(takenLog, overTwoHoursLater)).toBe('taken');
  });
});
