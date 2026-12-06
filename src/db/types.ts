export type DoseStatus = 'pending' | 'taken' | 'missed' | 'skipped';

export interface Medicine {
  id?: number;
  name: string;
  dosage: string;
  /** Daily scheduled times in 24-hour "HH:MM" format, e.g. ["08:00", "20:00"]. */
  times: string[];
  /** Days of the week (0 = Sunday .. 6 = Saturday). */
  daysOfWeek: number[];
  /** Inclusive start date in local "YYYY-MM-DD" format. */
  startDate: string;
  /** Optional inclusive end date in local "YYYY-MM-DD" format. */
  endDate?: string;
  notes?: string;
}

export interface DoseLog {
  id?: number;
  medicineId: number;
  /** Scheduled date-time as an ISO 8601 string. */
  scheduledAt: string;
  status: DoseStatus;
  /** Actual time marked taken as an ISO 8601 string. */
  takenAt?: string;
  /** Time when a reminder was triggered for this dose as an ISO 8601 string. */
  remindedAt?: string;
}
