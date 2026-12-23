import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/cn';
import { BrandMark } from '../shared/BrandMark';
import { MockModeBanner } from '../shared/MockModeBanner';
import { Button } from '../ui/Button';

const THEME = {
  patient: {
    page: 'bg-warm text-charcoal',
    sidebar: 'bg-white border-r border-line',
    header: 'bg-white border-b border-line',
    active: 'bg-forest text-white',
    inactive: 'text-charcoal hover:bg-mint/45',
    badge: 'bg-mint text-darkest',
    darkBanner: false,
    lightLogo: false,
  },
  caretaker: {
    page: 'bg-sage/30 text-darkest',
    sidebar: 'bg-white border-r border-sage/70',
    header: 'bg-white border-b border-sage/70',
    active: 'bg-teal-brand text-white',
    inactive: 'text-darkest hover:bg-mint/60',
    badge: 'bg-sage/40 text-darkest',
    darkBanner: false,
    lightLogo: false,
  },
  admin: {
    page: 'bg-navy text-warm',
    sidebar: 'bg-navy-card border-r border-navy-border',
    header: 'bg-navy-card border-b border-navy-border',
    active: 'bg-sage text-darkest font-semibold',
    inactive: 'text-mint/85 hover:bg-navy-border/60',
    badge: 'bg-navy-border text-mint',
    darkBanner: true,
    lightLogo: true,
  },
};

export function DashboardShell({
  roleTheme = 'patient',
  roleLabel,
  navItems,
  activeKey,
  onSelect,
  title,
  subtitle,
  headerActions,
  children,
}) {
  const { user, logout, mockBanner } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const theme = THEME[roleTheme] || THEME.patient;

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
  }

  return (
    <div className={cn('min-h-screen flex flex-col', theme.page)}>
      <MockModeBanner mockBanner={mockBanner} dark={theme.darkBanner} />

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside className={cn('hidden lg:flex w-64 shrink-0 flex-col p-4', theme.sidebar)}>
          <Link to="/" className="px-2 py-1.5">
            <BrandMark light={theme.lightLogo} />
          </Link>
          <span
            className={cn(
              'mt-3 mx-2 inline-flex w-fit rounded-pill px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
              theme.badge
            )}
          >
            {roleLabel}
          </span>

          <nav aria-label="Dashboard" className="mt-5 flex-1 space-y-1 overflow-y-auto">
            {navItems.map(({ key, label, Icon, badgeCount }) => {
              const active = activeKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  data-testid={`nav-${roleTheme}-${key}`}
                  onClick={() => onSelect(key)}
                  className={cn(
                    'cx-interactive w-full flex items-center justify-between gap-2.5 rounded-ctrl px-3 py-2.5 min-h-[44px] text-sm font-medium text-left',
                    active ? theme.active : theme.inactive
                  )}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </span>
                  {badgeCount > 0 && (
                    <span className="rounded-pill bg-[#8B2635] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className={cn('mt-4 pt-4 border-t', roleTheme === 'admin' ? 'border-navy-border' : 'border-line')}>
            <p className={cn('px-2 text-xs font-semibold truncate', roleTheme === 'admin' ? 'text-white' : 'text-darkest')}>
              {user?.fullName}
            </p>
            <p className={cn('px-2 text-xs truncate mb-3', roleTheme === 'admin' ? 'text-mint/70' : 'text-muted')}>
              {user?.email}
            </p>
            <Button
              variant={roleTheme === 'admin' ? 'sage' : 'secondary'}
              size="sm"
              loading={loggingOut}
              data-testid="dashboard-logout"
              onClick={handleLogout}
              className="w-full"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </Button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/45"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
            <aside className={cn('relative z-10 flex w-72 max-w-[82vw] flex-col p-4', theme.sidebar)}>
              <div className="flex items-center justify-between mb-4">
                <BrandMark light={theme.lightLogo} />
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-2 rounded-ctrl"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto">
                {navItems.map(({ key, label, Icon, badgeCount }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      onSelect(key);
                      setMobileNavOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 rounded-ctrl px-3 py-2.5 min-h-[44px] text-sm font-medium',
                      activeKey === key ? theme.active : theme.inactive
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {label}
                    </span>
                    {badgeCount > 0 && (
                      <span className="rounded-pill bg-[#8B2635] px-2 py-0.5 text-[11px] font-bold text-white">
                        {badgeCount}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
              <Button
                variant={roleTheme === 'admin' ? 'sage' : 'secondary'}
                size="sm"
                loading={loggingOut}
                onClick={handleLogout}
                className="mt-4 w-full"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </Button>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className={cn('px-4 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-3', theme.header)}>
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden flex h-11 w-11 items-center justify-center rounded-ctrl border border-line/60"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className={cn('font-display text-lg sm:text-xl font-bold truncate', roleTheme === 'admin' ? 'text-white' : 'text-darkest')}>
                  {title}
                </h1>
                {subtitle && (
                  <p className={cn('text-xs truncate', roleTheme === 'admin' ? 'text-mint/75' : 'text-muted')}>
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            {headerActions && <div className="flex items-center gap-2">{headerActions}</div>}
          </header>

          <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
