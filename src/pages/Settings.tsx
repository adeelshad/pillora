import {
  AlertCircle,
  Bell,
  BellOff,
  CheckCircle2,
  Download,
  Info,
  Send,
  Smartphone,
} from 'lucide-react';
import { useState } from 'react';
import { BigButton, Card } from '../components';
import { useDocumentTitle } from '../hooks';
import type { NotificationPermissionState } from '../lib';

export interface SettingsProps {
  remindersEnabled: boolean;
  onToggleReminders: (enabled: boolean) => void;
  permissionStatus: NotificationPermissionState;
  onRequestPermission: () => Promise<NotificationPermissionState>;
  onSendTestReminder: () => Promise<boolean>;
  canInstall: boolean;
  isInstalled: boolean;
  onInstallApp: () => Promise<boolean>;
}

function getPermissionSummary(status: NotificationPermissionState): {
  label: string;
  description: string;
  tone: 'success' | 'warning' | 'neutral';
} {
  switch (status) {
    case 'granted':
      return {
        label: 'Allowed',
        description:
          'Notifications are turned on. You will see both in-app banners and device notifications.',
        tone: 'success',
      };
    case 'denied':
      return {
        label: 'Blocked in browser',
        description:
          'Device notifications are blocked in your browser settings. You will still see the large in-app reminder banner when Pillora is open.',
        tone: 'warning',
      };
    case 'unsupported':
      return {
        label: 'Not supported on this browser',
        description:
          'This browser does not support device notifications. You will still see the large in-app reminder banner when Pillora is open.',
        tone: 'neutral',
      };
    default:
      return {
        label: 'Not turned on yet',
        description:
          'You have not allowed device notifications yet. Tap "Turn on reminders" below if you want them.',
        tone: 'neutral',
      };
  }
}

export function Settings({
  remindersEnabled,
  onToggleReminders,
  permissionStatus,
  onRequestPermission,
  onSendTestReminder,
  canInstall,
  isInstalled,
  onInstallApp,
}: SettingsProps) {
  useDocumentTitle('Settings & Help');
  const [testFeedback, setTestFeedback] = useState<string | null>(null);
  const permissionInfo = getPermissionSummary(permissionStatus);

  const handleTestReminder = async () => {
    const sentNotification = await onSendTestReminder();
    if (sentNotification) {
      setTestFeedback(
        'Test reminder shown at the top of the screen and sent as a device notification.',
      );
    } else {
      setTestFeedback(
        'Test reminder shown at the top of the screen. (Device notifications are currently off or blocked.)',
      );
    }
  };

  return (
    <section aria-labelledby="settings-heading" className="flex flex-col gap-5">
      <h1
        id="settings-heading"
        className="text-2xl sm:text-3xl font-bold text-slate-900"
      >
        Settings &amp; Help
      </h1>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-bold text-slate-900">
              Medicine reminders
            </h2>
            <p className="text-base text-slate-700">
              Show a large reminder banner when it is time for a dose.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={remindersEnabled}
            onClick={() => onToggleReminders(!remindersEnabled)}
            className={`inline-flex items-center gap-2 min-h-12 min-w-28 justify-center px-4 py-2 rounded-xl border-2 text-base font-bold cursor-pointer transition-colors ${
              remindersEnabled
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-white text-slate-900 border-slate-400 hover:bg-slate-100'
            }`}
          >
            {remindersEnabled ? (
              <>
                <Bell className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>On</span>
              </>
            ) : (
              <>
                <BellOff className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Off</span>
              </>
            )}
          </button>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-slate-900">
            Device notifications
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold border ${
              permissionInfo.tone === 'success'
                ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                : permissionInfo.tone === 'warning'
                  ? 'bg-amber-100 text-amber-950 border-amber-400'
                  : 'bg-slate-100 text-slate-900 border-slate-400'
            }`}
          >
            {permissionInfo.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{permissionInfo.label}</span>
          </span>
        </div>

        <p className="text-base text-slate-700">{permissionInfo.description}</p>

        <div className="flex flex-col sm:flex-row gap-3">
          {permissionStatus === 'default' ? (
            <BigButton
              size="md"
              icon={<Bell className="w-5 h-5" />}
              onClick={() => void onRequestPermission()}
            >
              Turn on reminders
            </BigButton>
          ) : null}
          <BigButton
            variant="secondary"
            size="md"
            icon={<Send className="w-5 h-5" />}
            onClick={() => void handleTestReminder()}
          >
            Send test reminder
          </BigButton>
        </div>

        {testFeedback ? (
          <p
            role="status"
            aria-live="polite"
            className="text-sm font-semibold text-teal-900 bg-teal-50 border border-teal-300 rounded-xl px-4 py-3"
          >
            {testFeedback}
          </p>
        ) : null}
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-slate-900">
          <Smartphone
            className="w-6 h-6 text-teal-800 shrink-0"
            aria-hidden="true"
          />
          <h2 className="text-xl font-bold">Install Pillora on your device</h2>
        </div>

        {isInstalled ? (
          <p className="text-base font-semibold text-emerald-900 bg-emerald-50 border border-emerald-300 rounded-xl px-4 py-3">
            Pillora is already installed on this device.
          </p>
        ) : (
          <>
            {canInstall ? (
              <div>
                <BigButton
                  size="md"
                  icon={<Download className="w-5 h-5" />}
                  onClick={() => void onInstallApp()}
                >
                  Install Pillora
                </BigButton>
              </div>
            ) : null}

            <div className="flex flex-col gap-2 text-base text-slate-800">
              <p>
                <strong>iPhone or iPad (Safari):</strong> Tap the{' '}
                <strong>Share</strong> button at the bottom of the screen, then
                tap <strong>Add to Home Screen</strong>.
              </p>
              <p>
                <strong>Android or Desktop Chrome:</strong> Tap{' '}
                <strong>Install Pillora</strong> above (or open the browser menu
                and choose <strong>Install app</strong>).
              </p>
            </div>
          </>
        )}
      </Card>

      <Card className="flex flex-col gap-3 bg-slate-100/70">
        <div className="flex items-center gap-2 text-slate-900">
          <Info className="w-6 h-6 text-teal-800 shrink-0" aria-hidden="true" />
          <h2 className="text-xl font-bold">How reminders work</h2>
        </div>
        <p className="text-base text-slate-800">
          Pillora checks your schedule every 30 seconds while the app is open or
          running in the background on your device.
        </p>
        <p className="text-base font-semibold text-slate-900">
          Important: Reminders when the app is completely closed are a planned
          future feature. For now, please keep Pillora open in a tab or in the
          background so reminders can reach you.
        </p>
      </Card>
    </section>
  );
}
