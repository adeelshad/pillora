import { BarChart3, CalendarCheck, Pill, PlusCircle } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Today', icon: CalendarCheck },
  { to: '/medicines', label: 'Medicines', icon: Pill },
  { to: '/add', label: 'Add', icon: PlusCircle },
  { to: '/report', label: 'Report', icon: BarChart3 },
] as const;

export function BottomNav() {
  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-0 inset-x-0 z-40 bg-white border-t-2 border-slate-300 shadow-[0_-2px_10px_rgba(15,23,42,0.06)]"
    >
      <ul className="max-w-2xl mx-auto grid grid-cols-4 gap-1 px-2 py-1.5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 min-h-16 min-w-12 rounded-xl px-2 py-2 text-sm font-bold transition-colors ${
                  isActive
                    ? 'bg-teal-50 text-teal-900 border-2 border-teal-700'
                    : 'text-slate-700 hover:bg-slate-100 border-2 border-transparent'
                }`
              }
            >
              <Icon className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
