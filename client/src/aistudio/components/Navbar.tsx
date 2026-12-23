import React, { useState } from 'react';
import { useApp, ColorTheme } from '../context/AppContext';
import {
  Zap,
  Bell,
  Menu,
  X,
  Palette,
  LogIn,
  LogOut,
  UserPlus,
  LayoutDashboard,
  AlertTriangle,
} from 'lucide-react';

const THEME_OPTIONS: { id: ColorTheme; label: string; dot: string }[] = [
  { id: 'carex', label: 'CareX Blue', dot: '#1d4ed8' },
  { id: 'evergreen', label: 'Evergreen', dot: '#059669' },
  { id: 'plum', label: 'Royal Plum', dot: '#9333ea' },
  { id: 'copper', label: 'Copper', dot: '#ea580c' },
  { id: 'oceanic', label: 'Oceanic', dot: '#0d9488' },
];

export const Navbar: React.FC = () => {
  const {
    colorTheme,
    setColorTheme,
    currentUser,
    currentRole,
    isAuthenticated,
    logout,
    mockBanner,
    unreadNotifCount,
    setIsNotifOpen,
    setIsInstantCareOpen,
    currentView,
    setCurrentView,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Home', view: 'landing' },
    { label: 'Find Care', view: 'find_care' },
    { label: 'How It Works', view: 'how_it_works' },
    { label: 'For Caretakers', view: 'for_caretakers' },
    { label: 'Plans', view: 'plans' },
  ];

  const getDashboardView = () => {
    if (currentRole === 'patient') return 'patient_dashboard';
    if (currentRole === 'caretaker') return 'caretaker_dashboard';
    return 'admin_dashboard';
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 transition-all">
      {/* Top Status & Theme Switcher Bar */}
      <div
        className="text-slate-200 px-4 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2 border-b border-white/10 transition-colors"
        style={{ backgroundColor: 'var(--cx-dark-bar)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isAuthenticated ? (
            <>
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span className="text-slate-300 truncate">
                Signed in as{' '}
                <strong className="text-indigo-300 capitalize">{currentRole}</strong> ({currentUser?.name})
              </span>
            </>
          ) : (
            <>
              <span className="inline-block w-2 h-2 rounded-full bg-indigo-400 shrink-0" />
              <span className="text-slate-200 font-medium truncate">
                CareX Pilot · Verified Caregiving Platform
              </span>
            </>
          )}
          {mockBanner?.hasMockServices && (
            <span
              className="hidden xl:inline-flex items-center gap-1 ml-2 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/30 text-amber-200 text-[10px] font-semibold"
              title={mockBanner.mockServices.map((s) => s.label).join(' · ')}
            >
              <AlertTriangle className="w-3 h-3" />
              Mock Mode: {mockBanner.mockServices.map((s) => s.service).join(', ')}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Dynamic 5-Theme Palette Switcher */}
          <div className="flex items-center gap-1.5 bg-white/10 px-2 py-0.5 rounded-md border border-white/10">
            <Palette className="w-3 h-3 text-indigo-300 shrink-0" />
            <span className="text-[10px] text-slate-300 hidden md:inline">Theme:</span>
            <div className="flex items-center gap-1">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setColorTheme(t.id)}
                  title={t.label}
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold transition-all ${
                    colorTheme === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0 border border-white/40"
                    style={{ backgroundColor: t.dot }}
                  />
                  <span className="hidden lg:inline">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {isAuthenticated && (
            <button
              type="button"
              onClick={logout}
              data-testid="topbar-logout"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-white/10 hover:bg-rose-500/80 text-white transition-colors"
            >
              <LogOut className="w-3 h-3" />
              <span>Logout</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Official Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentView('landing')}
              className="flex items-center gap-2.5 text-left group focus:outline-none"
            >
              <img
                src="/assets/aistudio/CarexPilot__Caring_Connections_in_Motion_b72ae859.png"
                alt="CareX Pilot — Care, Connect, Live Better"
                className="h-11 sm:h-12 w-auto object-contain group-hover:scale-[1.02] transition-transform"
              />
            </button>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <button
                key={link.view}
                onClick={() => setCurrentView(link.view)}
                className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-colors ${
                  currentView === link.view
                    ? 'text-indigo-700 bg-indigo-50/80 font-semibold'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100/60'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Right Action Items */}
          <div className="hidden sm:flex items-center gap-2.5">
            {/* Instant Care ₹99 Button */}
            <button
              onClick={() => setIsInstantCareOpen(true)}
              className="relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 hover:border-amber-300 transition-all shadow-xs"
              title="Priority caretaker matching"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
              </span>
              <Zap className="w-3.5 h-3.5 text-amber-600" />
              <span>Instant Care</span>
              <span className="text-[10px] bg-amber-200/80 text-amber-900 px-1 rounded font-bold">₹99</span>
            </button>

            {isAuthenticated ? (
              <>
                <button
                  onClick={() => setIsNotifOpen(true)}
                  className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotifCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-indigo-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {unreadNotifCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setCurrentView(getDashboardView())}
                  data-testid="nav-dashboard-btn"
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200 hover:border-indigo-300 bg-white hover:bg-indigo-50/40 transition-all text-left shadow-xs"
                >
                  {currentUser?.photoUrl ? (
                    <img
                      src={currentUser.photoUrl}
                      alt={currentUser.name}
                      className="w-7 h-7 rounded-full object-cover border border-indigo-200"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center uppercase">
                      {currentUser?.name?.charAt(0) || 'U'}
                    </div>
                  )}
                  <div className="text-left hidden lg:block">
                    <p className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[110px]">
                      {currentUser?.name?.split(' ')[0]}
                    </p>
                    <p className="text-[10px] text-indigo-700 capitalize font-semibold leading-none">
                      {currentRole} Portal
                    </p>
                  </div>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setCurrentView('login')}
                  data-testid="nav-login-btn"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl text-slate-700 hover:text-slate-950 hover:bg-slate-100 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </button>
                <button
                  onClick={() => setCurrentView('register')}
                  data-testid="nav-register-btn"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm shadow-indigo-600/20 transition-all"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Get Started
                </button>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <div className="flex md:hidden items-center gap-2">
            {isAuthenticated && (
              <button
                onClick={() => setIsNotifOpen(true)}
                className="relative p-2 text-slate-600 rounded-lg"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-indigo-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadNotifCount}
                  </span>
                )}
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-700 rounded-lg hover:bg-slate-100"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3">
          <div className="grid grid-cols-2 gap-2 pb-2 border-b border-slate-100">
            {isAuthenticated ? (
              <>
                <button
                  onClick={() => {
                    setCurrentView(getDashboardView());
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2 px-3 text-center text-xs font-bold rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 flex items-center justify-center gap-1.5"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  My Dashboard
                </button>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2 px-3 text-center text-xs font-bold rounded-xl bg-rose-50 text-rose-700 border border-rose-200"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    setCurrentView('login');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 px-3 text-center text-xs font-bold rounded-xl border border-slate-200 text-slate-800"
                >
                  Sign In
                </button>
                <button
                  onClick={() => {
                    setCurrentView('register');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 px-3 text-center text-xs font-bold rounded-xl bg-indigo-600 text-white"
                >
                  Get Started
                </button>
              </>
            )}
          </div>

          <div className="space-y-1">
            {navLinks.map((link) => (
              <button
                key={link.view}
                onClick={() => {
                  setCurrentView(link.view);
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
              >
                {link.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
