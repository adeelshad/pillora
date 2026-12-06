import Dexie, { type Table } from 'dexie';
import type { DoseLog, Medicine } from './types';

export class PilloraDatabase extends Dexie {
  medicines!: Table<Medicine, number>;
  doseLogs!: Table<DoseLog, number>;

  constructor(name = 'PilloraDB') {
    super(name);
    this.version(1).stores({
      medicines: '++id, name, startDate, endDate',
      doseLogs:
        '++id, medicineId, scheduledAt, status, [medicineId+scheduledAt]',
    });
    this.version(2)
      .stores({
        medicines: '++id, name, startDate, endDate',
        doseLogs:
          '++id, medicineId, scheduledAt, status, [medicineId+scheduledAt]',
      })
      .upgrade((tx) =>
        tx
          .table('doseLogs')
          .toCollection()
          .modify(() => {
            // Preserve all existing dose logs; remindedAt remains optional/undefined until reminded.
          }),
      );
  }
}

export const db = new PilloraDatabase();
