import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Map,
  Building2,
  CalendarClock,
  Sparkles,
  Bus,
  Menu,
  X,
  Clock,
  Footprints,
  Navigation,
} from 'lucide-react';
import { PACE_OPTIONS } from '../data/campusData';
import { formatHour } from '../utils/smartAssistant';

const NAV_ITEMS = [
  { to: '/', label: 'Campus Map', icon: Map },
  { to: '/directory', label: 'Directory', icon: Building2 },
  { to: '/planner', label: 'Class Planner', icon: CalendarClock },
  { to: '/assistant', label: 'Smart Assistant', icon: Sparkles },
  { to: '/transit', label: 'Shuttle & Access', icon: Bus },
];

const ROUTE_TITLES = {
  '/': 'Interactive Campus Map',
  '/directory': 'Building Directory & Custom Pins',
  '/planner': 'Class Schedule & Commute Analyzer',
  '/assistant': 'Simulated AI Campus Guide',
  '/transit': 'Shuttle Tracker & Accessibility',
};

export default function Layout({
  children,
  preferences,
  onUpdatePreferences,
  activeBarrierCount,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentPageTitle = ROUTE_TITLES[location.pathname] || 'Interactive Campus Map';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200">
      <div>
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-200">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white">
            <Navigation className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold tracking-tight text-slate-900 truncate">
              Smart Campus Navigator
            </p>
            <p className="text-xs text-slate-500 truncate">Northbridge University</p>
          </div>
        </div>

        <nav className="px-3 py-4 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 text-blue-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.to === '/transit' && activeBarrierCount > 0 && (
                  <span className="font-mono text-xs text-amber-700 tabular-nums">
                    {activeBarrierCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-4 space-y-4 bg-slate-50/70">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              Campus Clock
            </span>
            <span className="font-mono text-slate-900 tabular-nums">
              {formatHour(preferences.simulatedHour)}
            </span>
          </div>
          <input
            type="range"
            min="6"
            max="23"
            step="0.5"
            aria-label="Simulate campus time of day"
            value={preferences.simulatedHour}
            onChange={(e) =>
              onUpdatePreferences({
                ...preferences,
                simulatedHour: parseFloat(e.target.value),
              })
            }
            className="w-full accent-blue-700 cursor-pointer"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Adjust time to preview building hours and crowd predictions.
          </p>
        </div>

        <div>
          <label
            htmlFor="walking-pace-select"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5"
          >
            <Footprints className="h-3.5 w-3.5 text-slate-500" />
            Walking Pace
          </label>
          <select
            id="walking-pace-select"
            value={preferences.pace}
            onChange={(e) =>
              onUpdatePreferences({ ...preferences, pace: e.target.value })
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            {Object.values(PACE_OPTIONS).map((pace) => (
              <option key={pace.id} value={pace.id}>
                {pace.label} ({pace.metersPerMin} m/min)
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6 h-14">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap">
                Northbridge University
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {currentPageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {location.pathname !== '/assistant' ? (
              <button
                type="button"
                onClick={() => navigate('/assistant')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ask Campus Guide
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Map className="h-3.5 w-3.5" />
                Open Map
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
