import { CheckCircle2, RefreshCw, WifiOff, X } from 'lucide-react';
import { BigButton } from './BigButton';

export interface PwaStatusBannersProps {
  isOnline: boolean;
  needRefresh: boolean;
  showOfflineReady: boolean;
  onUpdateApp: () => void;
  onDismissOfflineReady: () => void;
}

export function PwaStatusBanners({
  isOnline,
  needRefresh,
  showOfflineReady,
  onUpdateApp,
  onDismissOfflineReady,
}: PwaStatusBannersProps) {
  return (
    <div className="flex flex-col">
      {!isOnline ? (
        <div
          role="status"
          aria-live="polite"
          className="bg-slate-800 text-white px-4 py-2.5 border-b border-slate-700"
        >
          <div className="max-w-2xl mx-auto flex items-center gap-2.5 text-sm sm:text-base font-semibold">
            <WifiOff className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>You are offline. Pillora still works.</span>
          </div>
        </div>
      ) : null}

      {needRefresh ? (
        <div
          role="status"
          aria-live="polite"
          className="bg-teal-50 border-b-2 border-teal-700 px-4 py-3.5"
        >
          <div className="max-w-2xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-teal-950 font-bold text-base">
              <RefreshCw
                className="w-5 h-5 text-teal-800 shrink-0"
                aria-hidden="true"
              />
              <span>A new version of Pillora is ready</span>
            </div>
            <BigButton
              size="md"
              icon={<RefreshCw className="w-5 h-5" />}
              onClick={onUpdateApp}
            >
              Update now
            </BigButton>
          </div>
        </div>
      ) : null}

      {showOfflineReady ? (
        <div
          role="status"
          aria-live="polite"
          className="bg-emerald-50 border-b-2 border-emerald-600 px-4 py-3"
        >
          <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-emerald-950 font-semibold text-base">
              <CheckCircle2
                className="w-5 h-5 text-emerald-800 shrink-0"
                aria-hidden="true"
              />
              <span>Pillora is ready to work offline</span>
            </div>
            <BigButton
              variant="secondary"
              size="md"
              icon={<X className="w-5 h-5" />}
              onClick={onDismissOfflineReady}
            >
              Dismiss
            </BigButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
