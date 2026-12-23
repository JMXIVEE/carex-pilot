import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { BrandMark } from '../../components/shared/BrandMark';
import { MockModeBanner } from '../../components/shared/MockModeBanner';
import { Button } from '../../components/ui/Button';
import { Alert, Badge, Card, Skeleton } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';

function useOverview(endpoint) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(endpoint);
      setData(res);
    } catch (err) {
      setError(err.message || 'Could not load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, error, loading, reload: load };
}

/**
 * PATIENT / GUARDIAN — Warm Off-white ground, Deep Forest accent, Card-led (Rule 4.3 #9)
 */
export function PatientLandingPage() {
  const { user, logout, mockBanner } = useAuth();
  const { data, error, loading } = useOverview('/patient/overview');
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
  }

  return (
    <div className="min-h-screen bg-warm text-charcoal">
      <MockModeBanner mockBanner={data?.mockBanner || mockBanner} />
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <BrandMark showTagline />
          <div className="flex items-center gap-3">
            <Badge variant="mint">Patient / Guardian</Badge>
            <Button
              variant="secondary"
              size="sm"
              loading={loggingOut}
              data-testid="dashboard-logout"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        <div className="rounded-panel bg-forest p-6 sm:p-8 text-white">
          <p className="text-xs font-semibold uppercase tracking-widest text-sage">
            Patient Dashboard
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold">
            Welcome, {user?.fullName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-mint/85">
            Your protected account is active and connected to MySQL. Profile editing, care
            requirements, smart matching, booking, payments, and CareX AI Assistant modules will
            attach here in Phases 4–10.
          </p>
        </div>

        {error && <Alert variant="error" role="alert">{error}</Alert>}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-28 rounded-card" />
            <Skeleton className="h-28 rounded-card" />
            <Skeleton className="h-28 rounded-card" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-5 space-y-1.5">
              <div className="flex items-center justify-between text-muted text-xs font-semibold uppercase">
                <span>Subscription Plan</span>
                <CheckCircle2 className="h-4 w-4 text-forest" aria-hidden="true" />
              </div>
              <p className="font-display text-2xl font-bold capitalize text-darkest">
                {data?.subscription?.plan || 'free'}
              </p>
              <p className="text-xs text-muted">
                Status: {data?.subscription?.status || 'active'}
              </p>
            </Card>

            <Card className="p-5 space-y-1.5">
              <div className="flex items-center justify-between text-muted text-xs font-semibold uppercase">
                <span>Upcoming Appointments</span>
                <CalendarClock className="h-4 w-4 text-forest" aria-hidden="true" />
              </div>
              <p className="font-display text-2xl font-bold tabular-nums text-darkest">
                {data?.counts?.upcomingAppointments ?? 0}
              </p>
              <p className="text-xs text-muted">Real database count</p>
            </Card>

            <Card className="p-5 space-y-1.5">
              <div className="flex items-center justify-between text-muted text-xs font-semibold uppercase">
                <span>Unread Notifications</span>
                <Bell className="h-4 w-4 text-forest" aria-hidden="true" />
              </div>
              <p className="font-display text-2xl font-bold tabular-nums text-darkest">
                {data?.counts?.unreadNotifications ?? 0}
              </p>
              <p className="text-xs text-muted">City: {data?.profile?.city || 'Not set'}</p>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

/**
 * CARETAKER — Sage ground, Muted Teal accent, Schedule-led (Rule 4.3 #9)
 */
export function CaretakerLandingPage() {
  const { user, logout, mockBanner } = useAuth();
  const { data, error, loading } = useOverview('/caretaker/overview');
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
  }

  return (
    <div className="min-h-screen bg-sage/35 text-darkest">
      <MockModeBanner mockBanner={data?.mockBanner || mockBanner} />
      <header className="border-b border-sage bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <BrandMark showTagline />
          <div className="flex items-center gap-3">
            <Badge variant="sage">Caretaker</Badge>
            <Button
              variant="secondary"
              size="sm"
              loading={loggingOut}
              data-testid="dashboard-logout"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-8 p-6 rounded-panel border-sage">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-brand">
              Caretaker Workspace
            </p>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-darkest">
              Hello, {user?.fullName}
            </h1>
            <p className="mt-2 text-sm text-muted">
              Your account is authenticated and protected. Upload documents in Phase 6 to complete
              verification and appear in patient smart matching.
            </p>
          </Card>

          <div className="lg:col-span-4 rounded-panel bg-darkest p-6 text-white flex flex-col justify-between">
            <span className="text-xs font-semibold uppercase tracking-widest text-sage">
              Verification Status
            </span>
            <div className="mt-3">
              <p className="font-display text-2xl font-bold capitalize">
                {(data?.profile?.verification_status || 'pending').replaceAll('_', ' ')}
              </p>
              <p className="mt-1 text-xs text-mint/80">
                City: {data?.profile?.city || 'Not set'} · Exp: {data?.profile?.experience_years ?? 0} yrs
              </p>
            </div>
          </div>
        </div>

        {error && <Alert variant="error" role="alert">{error}</Alert>}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-24 rounded-card" />
            <Skeleton className="h-24 rounded-card" />
            <Skeleton className="h-24 rounded-card" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-5 border-sage/70">
              <p className="text-xs font-semibold uppercase text-teal-brand">Pending Requests</p>
              <p className="mt-1 font-display text-3xl font-bold tabular-nums text-darkest">
                {data?.counts?.pendingRequests ?? 0}
              </p>
            </Card>
            <Card className="p-5 border-sage/70">
              <p className="text-xs font-semibold uppercase text-teal-brand">Upcoming Services</p>
              <p className="mt-1 font-display text-3xl font-bold tabular-nums text-darkest">
                {data?.counts?.upcomingAppointments ?? 0}
              </p>
            </Card>
            <Card className="p-5 border-sage/70">
              <p className="text-xs font-semibold uppercase text-teal-brand">Completed Services</p>
              <p className="mt-1 font-display text-3xl font-bold tabular-nums text-darkest">
                {data?.counts?.completedAppointments ?? 0}
              </p>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

/**
 * ADMINISTRATOR — Dark Navy ground, Sage accent, Table & chart-led (Rule 4.3 #9)
 */
export function AdminLandingPage() {
  const { user, logout, mockBanner } = useAuth();
  const { data, error, loading, reload } = useOverview('/admin/overview');
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
  }

  return (
    <div className="min-h-screen bg-navy text-warm">
      <MockModeBanner mockBanner={data?.mockBanner || mockBanner} dark />
      <header className="border-b border-navy-border bg-navy-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <BrandMark light showTagline />
          <div className="flex items-center gap-3">
            <Badge variant="navy">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Administrator
            </Badge>
            <Button
              variant="sage"
              size="sm"
              loading={loggingOut}
              data-testid="dashboard-logout"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sage">
              Admin Operations
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
              Signed in as {user?.fullName}
            </h1>
          </div>
          <Button
            variant="sage"
            size="sm"
            loading={loading}
            data-testid="admin-refresh-btn"
            onClick={reload}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh System Status
          </Button>
        </div>

        {error && <Alert variant="error" role="alert">{error}</Alert>}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', value: data?.stats?.totalUsers, Icon: Users },
            { label: 'Verified Caretakers', value: data?.stats?.verifiedCaretakers, Icon: ShieldCheck },
            { label: 'Pending Documents', value: data?.stats?.pendingDocuments, Icon: FileCheck2 },
            { label: 'Auth Events Logged', value: data?.stats?.recentAuthEvents, Icon: Activity },
          ].map(({ label, value, Icon }) => (
            <div
              key={label}
              className="rounded-card border border-navy-border bg-navy-card p-5"
            >
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-sage">
                <span>{label}</span>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-white">
                {loading ? '—' : value ?? 0}
              </p>
            </div>
          ))}
        </div>

        {/* Integration status table */}
        <div className="rounded-card border border-navy-border bg-navy-card overflow-hidden">
          <div className="border-b border-navy-border px-5 py-3.5">
            <h2 className="font-display text-base font-semibold text-white">
              Integration Modes (Live vs Mock)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-navy-border text-xs uppercase text-sage">
                <tr>
                  <th className="px-5 py-2.5">Service</th>
                  <th className="px-5 py-2.5">Mode</th>
                  <th className="px-5 py-2.5">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-border/60">
                {data?.integrations &&
                  Object.entries(data.integrations).map(([service, info]) => (
                    <tr key={service}>
                      <td className="px-5 py-2.5 font-medium capitalize text-white">{service}</td>
                      <td className="px-5 py-2.5">
                        <Badge variant={info.live ? 'mint' : 'amber'}>{info.mode}</Badge>
                      </td>
                      <td className="px-5 py-2.5 text-mint/80">{info.label}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
