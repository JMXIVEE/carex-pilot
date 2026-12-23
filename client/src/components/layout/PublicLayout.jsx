import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth, dashboardPathForRole } from '../../context/AuthContext';
import { cn } from '../../lib/cn';
import { BrandMark } from '../shared/BrandMark';
import { MockModeBanner } from '../shared/MockModeBanner';
import { Button } from '../ui/Button';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/caretakers', label: 'Find Caretakers' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/services', label: 'Services' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export function PublicLayout({ children }) {
  const { user, mockBanner } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-warm text-charcoal">
      <MockModeBanner mockBanner={mockBanner} />

      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="shrink-0">
            <BrandMark />
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    'cx-interactive rounded-pill px-3.5 py-2 text-sm font-medium',
                    active
                      ? 'bg-mint text-darkest font-semibold'
                      : 'text-charcoal hover:bg-warm hover:text-forest'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            {user ? (
              <Link to={dashboardPathForRole(user.role)}>
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((p) => !p)}
            className="lg:hidden flex h-11 w-11 items-center justify-center rounded-ctrl border border-line text-charcoal"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-line bg-white px-4 py-3 space-y-1"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block rounded-ctrl px-3 py-2.5 min-h-[44px] text-sm font-medium text-charcoal hover:bg-warm"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 flex flex-col gap-2 border-t border-line">
              {user ? (
                <Link to={dashboardPathForRole(user.role)} onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Open Dashboard</Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" className="w-full">
                      Login
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full">Get Started</Button>
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-line bg-darkest text-mint">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3 md:col-span-1">
            <BrandMark light showTagline />
            <p className="text-xs leading-relaxed text-mint/75">
              Connecting people with the right care, at the right time. Discover, verify, and coordinate caregiving through one platform.
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-3">Platform</h3>
            <ul className="space-y-2 text-sm text-mint/80">
              <li><Link to="/caretakers" className="hover:text-white">Find Caretakers</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link to="/services" className="hover:text-white">Services</Link></li>
              <li><Link to="/pricing" className="hover:text-white">Pricing</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-3">Company</h3>
            <ul className="space-y-2 text-sm text-mint/80">
              <li><Link to="/about" className="hover:text-white">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact Us</Link></li>
              <li><Link to="/privacy" className="hover:text-white">Privacy &amp; Security</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-3">Important Notice</h3>
            <p className="text-xs leading-relaxed text-mint/75">
              CAREX PILOT and Instant Care are not emergency medical services. For urgent medical emergencies, call local emergency services (112 or 108 in India) immediately.
            </p>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-mint/65">
          © {new Date().getFullYear()} CAREX PILOT. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
