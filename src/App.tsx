import { Pill } from 'lucide-react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BottomNav } from './components';
import { AddMedicine } from './pages/AddMedicine';
import { Medicines } from './pages/Medicines';
import { Report } from './pages/Report';
import { Today } from './pages/Today';

export function App() {
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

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
          <div className="max-w-2xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <Pill className="w-6 h-6" />
              </span>
              <span className="text-xl font-extrabold tracking-tight text-slate-900">
                Pillora
              </span>
            </div>
            <p className="text-sm font-semibold text-slate-700 text-right">
              {todayLabel}
            </p>
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 w-full max-w-2xl mx-auto px-4 pt-6 pb-28"
        >
          <Routes>
            <Route path="/" element={<Today />} />
            <Route path="/medicines" element={<Medicines />} />
            <Route path="/medicines/:id/edit" element={<AddMedicine />} />
            <Route path="/add" element={<AddMedicine />} />
            <Route path="/report" element={<Report />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <BottomNav />
      </div>
    </BrowserRouter>
  );
}

export default App;
