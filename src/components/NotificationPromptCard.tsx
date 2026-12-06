import { Bell } from 'lucide-react';
import { BigButton } from './BigButton';
import { Card } from './Card';

export interface NotificationPromptCardProps {
  onTurnOn: () => void;
  onDismiss: () => void;
}

export function NotificationPromptCard({
  onTurnOn,
  onDismiss,
}: NotificationPromptCardProps) {
  return (
    <Card className="mb-5 border-2 border-teal-700 bg-teal-50/50 flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <div
          className="w-12 h-12 rounded-full bg-teal-100 text-teal-900 border border-teal-300 flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <Bell className="w-6 h-6" />
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold text-slate-900">
            Pillora can remind you when it&apos;s time for your medicine
          </h2>
          <p className="text-base text-slate-700">
            Allow notifications so you see a gentle alert on your screen while
            Pillora is open or in the background.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <BigButton size="md" onClick={onTurnOn}>
          Turn on reminders
        </BigButton>
        <BigButton variant="secondary" size="md" onClick={onDismiss}>
          Not now
        </BigButton>
      </div>
    </Card>
  );
}
