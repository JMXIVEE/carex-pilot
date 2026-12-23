import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, Stethoscope, Users } from 'lucide-react';
import { OrganicLeafVisual } from '../../components/auth/OrganicLeafVisual';
import { BrandMark } from '../../components/shared/BrandMark';
import { MockModeBanner } from '../../components/shared/MockModeBanner';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/cn';

const ROLE_OPTIONS = [
  { id: 'patient', label: 'Patient / Guardian', Icon: Users, testId: 'login-role-patient' },
  { id: 'caretaker', label: 'Caretaker', Icon: Stethoscope, testId: 'login-role-caretaker' },
  { id: 'admin', label: 'Administrator', Icon: ShieldCheck, testId: 'login-role-admin' },
];

export function LoginPage() {
  const { login, mockBanner } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [roleHint, setRoleHint] = useState('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(location.state?.notice || '');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!email.trim() || !password) {
      setError('Enter your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await login({
        email: email.trim(),
        password,
        roleHint,
        rememberMe,
      });
      setSuccessMsg('Sign-in successful. Opening your dashboard...');
      navigate(result.redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Email or password is incorrect.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-warm flex flex-col">
      <MockModeBanner mockBanner={mockBanner} />

      <main className="flex-1 flex items-center justify-center p-0 sm:p-6 lg:p-10">
        <div className="w-full max-w-5xl bg-white sm:rounded-panel sm:border sm:border-line sm:shadow-soft overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Mobile top compact visual */}
          <div className="lg:hidden">
            <OrganicLeafVisual compact />
          </div>

          {/* Left Calm Form Panel */}
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <Link to="/login" className="inline-flex">
                  <BrandMark showTagline />
                </Link>
                <Link
                  to="/privacy"
                  className="text-xs font-medium text-muted hover:text-forest underline underline-offset-2"
                >
                  Privacy
                </Link>
              </div>

              <div className="mt-8">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-darkest">
                  Welcome Back to CAREX PILOT
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Log in to manage your care, connect with trusted caretakers, and access your personalized dashboard.
                </p>
              </div>

              {/* Role selector UX hint only — server always determines actual role */}
              <div className="mt-6">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                  Select Account Type
                </span>
                <div
                  role="tablist"
                  aria-label="Account type"
                  className="grid grid-cols-3 gap-1.5 rounded-ctrl bg-warm p-1 border border-line"
                >
                  {ROLE_OPTIONS.map(({ id, label, Icon, testId }) => {
                    const active = roleHint === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        data-testid={testId}
                        onClick={() => {
                          setRoleHint(id);
                          setError('');
                        }}
                        className={cn(
                          'cx-interactive flex flex-col sm:flex-row items-center justify-center gap-1.5 rounded-[8px] px-2 py-2.5 min-h-[44px] text-xs font-semibold',
                          active
                            ? 'bg-forest text-white shadow-sm'
                            : 'text-charcoal hover:bg-mint/45'
                        )}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{id === 'patient' ? 'Patient' : label}</span>
                      </button>
                    );
                  })}
                </div>
                {roleHint === 'admin' && (
                  <p className="mt-1.5 text-xs text-muted">
                    Administrator accounts are provisioned via CLI (<code className="rounded bg-warm px-1 py-0.5 font-mono text-[11px]">npm run admin:create</code>).
                  </p>
                )}
              </div>

              {/* aria-live error / success feedback */}
              <div aria-live="polite" className="mt-4 space-y-2">
                {error && (
                  <Alert variant="error" role="alert">
                    {error}
                  </Alert>
                )}
                {successMsg && (
                  <Alert variant="success" role="status">
                    {successMsg}
                  </Alert>
                )}
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                <Input
                  label="Email address"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />

                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  rightSlot={
                    <button
                      type="button"
                      data-testid="login-password-toggle"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="cx-interactive flex h-9 w-9 items-center justify-center rounded-ctrl text-muted hover:bg-warm hover:text-darkest"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  }
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex items-center gap-2 text-sm text-charcoal cursor-pointer select-none min-h-[44px]">
                    <input
                      type="checkbox"
                      data-testid="login-remember-me"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-line text-forest accent-forest"
                    />
                    <span>Remember me</span>
                  </label>

                  <Link
                    to="/forgot-password"
                    data-testid="login-forgot-link"
                    className="text-sm font-medium text-forest hover:text-midgreen underline underline-offset-2"
                  >
                    Forgot password?
                  </Link>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  loading={submitting}
                  data-testid="login-submit"
                  className="w-full"
                >
                  {submitting ? 'Signing in...' : 'Log in'}
                </Button>
              </form>

              <p className="mt-6 text-center text-sm text-muted">
                New to CAREX PILOT?{' '}
                <Link
                  to="/register"
                  data-testid="login-register-link"
                  className="font-semibold text-forest hover:text-midgreen underline underline-offset-2"
                >
                  Create an account
                </Link>
              </p>
            </div>

            <p className="mt-8 border-t border-line pt-4 text-xs leading-relaxed text-muted">
              For security, CAREX PILOT records sign-in activity and notifies the platform owner.{' '}
              <Link to="/privacy" className="underline hover:text-forest">
                Read privacy notice
              </Link>
              .
            </p>
          </div>

          {/* Desktop Right Organic Leaf Visual */}
          <div className="hidden lg:block lg:col-span-6">
            <OrganicLeafVisual />
          </div>
        </div>
      </main>
    </div>
  );
}
