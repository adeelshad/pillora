import type { DoseLog } from '../db/types';
import { MISSED_THRESHOLD_MS } from './schedule';

export type NotificationPermissionState =
  NotificationPermission | 'unsupported';

const REMINDERS_ENABLED_KEY = 'pillora_reminders_enabled';
const PROMPT_DISMISSED_KEY = 'pillora_notification_prompt_dismissed';

/**
 * Returns true when a dose is pending, has not been reminded yet,
 * and its scheduled time has arrived within the last 2 hours.
 */
export function isDoseDueForReminder(
  log: DoseLog,
  now: Date = new Date(),
): boolean {
  if (log.status !== 'pending') {
    return false;
  }
  if (log.remindedAt) {
    return false;
  }

  const scheduledMs = new Date(log.scheduledAt).getTime();
  const elapsedMs = now.getTime() - scheduledMs;

  return elapsedMs >= 0 && elapsedMs <= MISSED_THRESHOLD_MS;
}

export function getNotificationPermissionState(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function loadRemindersEnabled(): boolean {
  try {
    const saved = window.localStorage.getItem(REMINDERS_ENABLED_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

export function saveRemindersEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(REMINDERS_ENABLED_KEY, String(enabled));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function loadPromptDismissed(): boolean {
  try {
    return window.localStorage.getItem(PROMPT_DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function savePromptDismissed(dismissed: boolean): void {
  try {
    window.localStorage.setItem(PROMPT_DISMISSED_KEY, String(dismissed));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Sends a Web Notification using the Service Worker registration when available,
 * falling back to the standard Notification constructor.
 */
export async function sendBrowserNotification(
  title: string,
  body: string,
  tag?: string,
): Promise<boolean> {
  if (getNotificationPermissionState() !== 'granted') {
    return false;
  }

  const options: NotificationOptions = {
    body,
    tag,
    icon: '/favicon.svg',
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(title, options);
        return true;
      }
    }
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
