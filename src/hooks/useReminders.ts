import { useCallback, useEffect, useRef, useState } from 'react';
import { db } from '../db';
import {
  ensureDoseLogsForDate,
  formatTimeDisplay,
  getLocalDayBoundsIso,
  getNotificationPermissionState,
  isDoseDueForReminder,
  loadPromptDismissed,
  loadRemindersEnabled,
  savePromptDismissed,
  saveRemindersEnabled,
  sendBrowserNotification,
  type NotificationPermissionState,
} from '../lib';

export interface ActiveReminderAlert {
  logId: number;
  medicineName: string;
  dosage: string;
  scheduledAt: string;
  isTest?: boolean;
}

interface SnoozedEntry {
  alert: ActiveReminderAlert;
  wakeAtMs: number;
}

const CHECK_INTERVAL_MS = 30_000;
const SNOOZE_DURATION_MS = 10 * 60_000;

export function useReminders() {
  const [remindersEnabled, setRemindersEnabledState] = useState<boolean>(() =>
    loadRemindersEnabled(),
  );
  const [permissionStatus, setPermissionStatus] =
    useState<NotificationPermissionState>(() =>
      getNotificationPermissionState(),
    );
  const [promptDismissed, setPromptDismissed] = useState<boolean>(() =>
    loadPromptDismissed(),
  );
  const [activeAlerts, setActiveAlerts] = useState<ActiveReminderAlert[]>([]);
  const snoozedRef = useRef<SnoozedEntry[]>([]);

  const setRemindersEnabled = useCallback((enabled: boolean) => {
    setRemindersEnabledState(enabled);
    saveRemindersEnabled(enabled);
    if (!enabled) {
      setActiveAlerts([]);
      snoozedRef.current = [];
    }
  }, []);

  const dismissPrompt = useCallback(() => {
    setPromptDismissed(true);
    savePromptDismissed(true);
  }, []);

  const requestPermission =
    useCallback(async (): Promise<NotificationPermissionState> => {
      if (typeof window === 'undefined' || !('Notification' in window)) {
        setPermissionStatus('unsupported');
        return 'unsupported';
      }

      const result = await Notification.requestPermission();
      setPermissionStatus(result);
      if (result === 'denied') {
        setPromptDismissed(true);
        savePromptDismissed(true);
      }
      return result;
    }, []);

  const checkDueDoses = useCallback(async () => {
    if (!remindersEnabled) return;

    const now = new Date();
    const nowMs = now.getTime();

    // 1. Re-activate any snoozed alerts whose 10-minute timer has elapsed
    const stillSnoozed: SnoozedEntry[] = [];
    const wokenAlerts: ActiveReminderAlert[] = [];

    for (const entry of snoozedRef.current) {
      if (nowMs >= entry.wakeAtMs) {
        const currentLog = await db.doseLogs.get(entry.alert.logId);
        if (currentLog && currentLog.status === 'pending') {
          wokenAlerts.push(entry.alert);
        }
      } else {
        stillSnoozed.push(entry);
      }
    }
    snoozedRef.current = stillSnoozed;

    // 2. Ensure today's logs exist and check for newly due doses
    await ensureDoseLogsForDate(now);
    const { startIso, endIso } = getLocalDayBoundsIso(now);
    const todayLogs = await db.doseLogs
      .where('scheduledAt')
      .between(startIso, endIso, true, true)
      .toArray();

    const dueLogs = todayLogs.filter((log) => isDoseDueForReminder(log, now));
    const medicines = dueLogs.length > 0 ? await db.medicines.toArray() : [];
    const medicinesById = new Map(
      medicines
        .filter((m) => m.id !== undefined)
        .map((m) => [m.id as number, m]),
    );

    const newAlerts: ActiveReminderAlert[] = [];

    for (const log of dueLogs) {
      if (log.id === undefined) continue;
      const medicine = medicinesById.get(log.medicineId);
      if (!medicine) continue;

      await db.doseLogs.update(log.id, { remindedAt: now.toISOString() });

      const alert: ActiveReminderAlert = {
        logId: log.id,
        medicineName: medicine.name,
        dosage: medicine.dosage,
        scheduledAt: log.scheduledAt,
      };
      newAlerts.push(alert);

      void sendBrowserNotification(
        `Time for ${medicine.name}`,
        `${medicine.dosage} scheduled at ${formatTimeDisplay(log.scheduledAt)}`,
        `pillora-dose-${log.id}`,
      );
    }

    for (const woken of wokenAlerts) {
      void sendBrowserNotification(
        `Reminder: ${woken.medicineName}`,
        `${woken.dosage} scheduled at ${formatTimeDisplay(woken.scheduledAt)}`,
        `pillora-dose-${woken.logId}`,
      );
    }

    if (newAlerts.length > 0 || wokenAlerts.length > 0) {
      setActiveAlerts((prev) => {
        const existingIds = new Set(prev.map((a) => a.logId));
        const combined = [...prev];
        for (const alert of [...newAlerts, ...wokenAlerts]) {
          if (!existingIds.has(alert.logId)) {
            combined.push(alert);
            existingIds.add(alert.logId);
          }
        }
        return combined;
      });
    }
  }, [remindersEnabled]);

  useEffect(() => {
    if (!remindersEnabled) return;

    const initialTimer = window.setTimeout(() => {
      void checkDueDoses();
    }, 0);

    const interval = window.setInterval(() => {
      void checkDueDoses();
    }, CHECK_INTERVAL_MS);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [remindersEnabled, checkDueDoses]);

  const markAlertTaken = useCallback(async (alert: ActiveReminderAlert) => {
    if (!alert.isTest) {
      await db.doseLogs.update(alert.logId, {
        status: 'taken',
        takenAt: new Date().toISOString(),
      });
    }
    setActiveAlerts((prev) => prev.filter((a) => a.logId !== alert.logId));
    snoozedRef.current = snoozedRef.current.filter(
      (s) => s.alert.logId !== alert.logId,
    );
  }, []);

  const snoozeAlert = useCallback((alert: ActiveReminderAlert) => {
    setActiveAlerts((prev) => prev.filter((a) => a.logId !== alert.logId));
    if (!alert.isTest) {
      snoozedRef.current.push({
        alert,
        wakeAtMs: Date.now() + SNOOZE_DURATION_MS,
      });
    }
  }, []);

  const sendTestReminder = useCallback(async (): Promise<boolean> => {
    const testAlert: ActiveReminderAlert = {
      logId: -Date.now(),
      medicineName: 'Sample Medicine',
      dosage: '1 tablet',
      scheduledAt: new Date().toISOString(),
      isTest: true,
    };

    setActiveAlerts((prev) => [testAlert, ...prev.filter((a) => !a.isTest)]);

    return sendBrowserNotification(
      'Pillora Test Reminder',
      'This is how your medicine reminders will look.',
      'pillora-test-reminder',
    );
  }, []);

  const shouldShowPermissionPrompt =
    remindersEnabled && permissionStatus === 'default' && !promptDismissed;

  return {
    activeAlerts,
    remindersEnabled,
    setRemindersEnabled,
    permissionStatus,
    shouldShowPermissionPrompt,
    dismissPrompt,
    requestPermission,
    markAlertTaken,
    snoozeAlert,
    sendTestReminder,
  };
}
