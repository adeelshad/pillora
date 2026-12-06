import { BellRing, Check, Clock } from 'lucide-react';
import type { ActiveReminderAlert } from '../hooks';
import { formatTimeDisplay } from '../lib';
import { BigButton } from './BigButton';

export interface ReminderBannerProps {
  alerts: ActiveReminderAlert[];
  onTaken: (alert: ActiveReminderAlert) => void;
  onSnooze: (alert: ActiveReminderAlert) => void;
}

export function ReminderBanner({
  alerts,
  onTaken,
  onSnooze,
}: ReminderBannerProps) {
  return (
    <div aria-live="assertive" aria-atomic="true">
      {alerts.length > 0 ? (
        <div className="bg-amber-50 border-b-2 border-amber-500 px-4 py-4">
          <div className="max-w-2xl mx-auto flex flex-col gap-4">
            {alerts.map((alert) => (
              <div
                key={alert.logId}
                role="region"
                aria-label={`Medicine reminder for ${alert.medicineName}`}
                className="rounded-2xl bg-white border-2 border-amber-600 p-4 sm:p-5 shadow-md flex flex-col gap-4"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-full bg-amber-100 text-amber-900 border border-amber-400 flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <BellRing className="w-6 h-6" />
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <p className="text-sm font-extrabold uppercase tracking-wide text-amber-900">
                      {alert.isTest
                        ? 'Test reminder'
                        : 'Time for your medicine'}
                    </p>
                    <h2 className="text-xl font-bold text-slate-900">
                      {alert.medicineName}
                    </h2>
                    <p className="text-base font-semibold text-slate-800">
                      {alert.dosage} &bull;{' '}
                      {formatTimeDisplay(alert.scheduledAt)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <BigButton
                    fullWidth
                    icon={<Check className="w-6 h-6" />}
                    onClick={() => onTaken(alert)}
                  >
                    {alert.isTest ? 'Dismiss' : 'Taken'}
                  </BigButton>
                  {!alert.isTest ? (
                    <BigButton
                      variant="secondary"
                      size="md"
                      icon={<Clock className="w-5 h-5" />}
                      onClick={() => onSnooze(alert)}
                    >
                      Snooze (10 min)
                    </BigButton>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
