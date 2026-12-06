import { Pill, Settings as SettingsIcon } from 'lucide-react';
import { useState } from 'react';
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import {
  BottomNav,
  NotificationPromptCard,
  PwaStatusBanners,
  ReminderBanner,
} from './components';
import { useOnlineStatus, usePwaInstall, useReminders } from './hooks';
import { AddMedicine } from './pages/AddMedicine';
import { Medicines } from './pages/Medicines';
import { NotFound } from './pages/NotFound';
import { Report } from './pages/Report';
import { Settings } from './pages/Settings';
import { Today } from './pages/Today';

const OFFLINE_READY_DISMISSED_KEY = 'pillora_offline_ready_dismissed';

function loadOfflineReadyDismissed(): boolean {
  try {
    return window.localStorage.getItem(OFFLINE_READY_DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function App() {
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const isOnline = useOnlineStatus();
  const { canInstall, isInstalled, promptInstall } = usePwaInstall();
  const [offlineReadyDismissed, setOfflineReadyDismissed] = useState<boolean>(
    () => loadOfflineReadyDismissed(),
  );

  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  const dismissOfflineReady = () => {
    setOfflineReady(false);
    setOfflineReadyDismissed(true);
    try {
      window.localStorage.setItem(OFFLINE_READY_DISMISSED_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  const {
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
  } = useReminders();

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-teal-700 focus:px-4 focus:py-3 focus:text-white focus:font-bold"
        >
          Skip to main content
        </a>

        <header className="bg-white border-b border-slate-300 sticky top-0 z-30">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <Pill className="w-6 h-6" />
              </span>
              <div className="flex flex-col">
                <span className="text-xl font-extrabold tracking-tight text-slate-900 leading-tight">
                  Pillora
                </span>
                <span className="text-sm font-semibold text-slate-700">
                  {todayLabel}
                </span>
              </div>
            </div>

            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `inline-flex items-center gap-2 min-h-12 min-w-12 px-3.5 py-2 rounded-xl border-2 text-base font-bold transition-colors ${
                  isActive
                    ? 'bg-teal-50 text-teal-900 border-teal-700'
                    : 'bg-white text-slate-900 border-slate-300 hover:bg-slate-100'
                }`
              }
            >
              <SettingsIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Help</span>
            </NavLink>
          </div>
        </header>

        <PwaStatusBanners
          isOnline={isOnline}
          needRefresh={needRefresh}
          showOfflineReady={offlineReady && !offlineReadyDismissed}
          onUpdateApp={() => void updateServiceWorker(true)}
          onDismissOfflineReady={dismissOfflineReady}
        />

        <ReminderBanner
          alerts={activeAlerts}
          onTaken={(alert) => void markAlertTaken(alert)}
          onSnooze={snoozeAlert}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-2xl mx-auto px-4 pt-6 pb-28 focus:outline-none"
        >
          {shouldShowPermissionPrompt ? (
            <NotificationPromptCard
              onTurnOn={() => void requestPermission()}
              onDismiss={dismissPrompt}
            />
          ) : null}

          <Routes>
            <Route path="/" element={<Today />} />
            <Route path="/medicines" element={<Medicines />} />
            <Route path="/medicines/:id/edit" element={<AddMedicine />} />
            <Route path="/add" element={<AddMedicine />} />
            <Route path="/report" element={<Report />} />
            <Route
              path="/settings"
              element={
                <Settings
                  remindersEnabled={remindersEnabled}
                  onToggleReminders={setRemindersEnabled}
                  permissionStatus={permissionStatus}
                  onRequestPermission={requestPermission}
                  onSendTestReminder={sendTestReminder}
                  canInstall={canInstall}
                  isInstalled={isInstalled}
                  onInstallApp={promptInstall}
                />
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        <BottomNav />
      </div>
    </BrowserRouter>
  );
}

export default App;
