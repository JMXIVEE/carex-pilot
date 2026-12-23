import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Users,
  Stethoscope,
  UserCheck,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Zap,
  KeyRound,
  ArrowLeft,
  BadgeCheck,
  Loader2,
  Palette,
  Upload,
  FileText,
} from 'lucide-react';
import { useApp, ColorTheme } from '../context/AppContext';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

const THEME_DOTS: { id: ColorTheme; label: string; dot: string }[] = [
  { id: 'carex', label: 'CareX Blue', dot: '#1d4ed8' },
  { id: 'evergreen', label: 'Evergreen', dot: '#059669' },
  { id: 'plum', label: 'Royal Plum', dot: '#9333ea' },
  { id: 'copper', label: 'Copper', dot: '#ea580c' },
  { id: 'oceanic', label: 'Oceanic', dot: '#0d9488' },
];

export const AuthPortal: React.FC<{ initialMode?: AuthMode }> = ({ initialMode = 'login' }) => {
  const {
    login,
    register,
    forgotPassword,
    resetPassword,
    setCurrentView,
    colorTheme,
    setColorTheme,
    mockBanner,
  } = useApp();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [roleHint, setRoleHint] = useState<'patient' | 'caretaker' | 'admin'>('patient');
  const [regRole, setRegRole] = useState<'patient' | 'caretaker'>('patient');

  // Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Register fields
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    city: 'Bengaluru',
    area: '',
    age: '',
    gender: '',
    address: '',
    emergencyContact: '',
    experienceYears: '2',
    skills: 'Elderly Care, Medication Assistance',
    qualifications: '',
    languages: 'English, Hindi',
    about: '',
    documentType: 'caregiving_certificate',
  });
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [signupVerification, setSignupVerification] = useState<any>(null);
  const certInputRef = useRef<HTMLInputElement>(null);

  // Reset password fields
  const [resetToken, setResetToken] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('token') || '';
  });
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successMsg, setSuccessMsg] = useState('');
  const [showPrivacyInfo, setShowPrivacyInfo] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setSuccessMsg('');
    setFieldErrors({});
  }, [initialMode]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setSuccessMsg('');
    setFieldErrors({});
    if (next === 'login') setCurrentView('login');
    else if (next === 'register') setCurrentView('register');
    else if (next === 'forgot') setCurrentView('forgot_password');
    else if (next === 'reset') setCurrentView('reset_password');
  };

  const getPasswordStrength = (pw: string) => {
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score++;
    return score;
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!email.trim() || !password) {
      setError('Enter your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      await login({
        email: email.trim(),
        password,
        roleHint,
        rememberMe,
      });
    } catch (err: any) {
      setError(err?.message || 'Email or password is incorrect.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setFieldErrors({});
    setSignupVerification(null);

    if (regForm.password !== regForm.confirmPassword) {
      setFieldErrors({ confirmPassword: 'Passwords do not match' });
      setError('Please make sure both passwords match.');
      return;
    }

    if (regRole === 'caretaker' && !certificateFile) {
      setFieldErrors({
        certificate: 'Upload a real PDF, JPG, or PNG qualification certificate to verify your caretaker account.',
      });
      setError('Certificate upload is required for Caretakers so Gemini AI can verify your qualifications.');
      return;
    }

    let payload: any;
    if (regRole === 'patient') {
      payload = {
        role: 'patient' as const,
        fullName: regForm.fullName,
        email: regForm.email,
        phone: regForm.phone,
        password: regForm.password,
        confirmPassword: regForm.confirmPassword,
        city: regForm.city,
        area: regForm.area,
        age: regForm.age ? Number(regForm.age) : null,
        gender: regForm.gender,
        address: regForm.address,
        emergencyContact: regForm.emergencyContact,
      };
    } else {
      const fd = new FormData();
      fd.append('role', 'caretaker');
      fd.append('fullName', regForm.fullName);
      fd.append('email', regForm.email);
      fd.append('phone', regForm.phone);
      fd.append('password', regForm.password);
      fd.append('confirmPassword', regForm.confirmPassword);
      fd.append('city', regForm.city);
      fd.append('area', regForm.area);
      fd.append('gender', regForm.gender);
      fd.append('experienceYears', String(Number(regForm.experienceYears || 0)));
      fd.append('skills', regForm.skills);
      fd.append('qualifications', regForm.qualifications);
      fd.append('languages', regForm.languages);
      fd.append('about', regForm.about);
      fd.append('documentType', regForm.documentType || 'caregiving_certificate');
      fd.append('certificate', certificateFile!);
      payload = fd;
    }

    setSubmitting(true);
    try {
      const res = await register(payload);
      setSuccessMsg(res.message);
      if (res.verification) {
        setSignupVerification(res.verification);
      }
      setEmail(regForm.email);
      setRoleHint(regRole);
      setCertificateFile(null);
      if (certInputRef.current) certInputRef.current.value = '';
    } catch (err: any) {
      setError(err?.message || 'Could not complete registration.');
      if (Array.isArray(err?.details)) {
        const mapped: Record<string, string> = {};
        err.details.forEach((d: any) => {
          mapped[d.field] = d.message;
        });
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await forgotPassword(email.trim());
      setSuccessMsg(res.message);
    } catch (err: any) {
      setError(err?.message || 'Could not send reset link.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!resetToken.trim()) {
      setError('Reset link token is missing.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await resetPassword({
        token: resetToken.trim(),
        password: newPassword,
        confirmPassword: confirmNewPassword,
      });
      setSuccessMsg(res.message);
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      setError(err?.message || 'Reset link is invalid or expired.');
    } finally {
      setSubmitting(false);
    }
  };

  const pwStrength = getPasswordStrength(regForm.password);

  return (
    <div className="relative min-h-[calc(100vh-110px)] flex items-center justify-center py-8 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Ambient trendy gradient orbs matching active theme */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full blur-[120px] opacity-25"
        style={{ background: 'var(--color-indigo-400)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 w-[420px] h-[420px] rounded-full blur-[130px] opacity-20"
        style={{ background: 'var(--cx-dark-end)' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-6xl rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 bg-white/95 backdrop-blur-xl grid grid-cols-1 lg:grid-cols-12"
      >
        {/* LEFT TRENDY BRAND & SHOWCASE PANEL */}
        <div className="lg:col-span-5 cx-dark-gradient text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          {/* Subtle glowing mesh & grid texture */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="pointer-events-none absolute -right-20 top-1/3 w-72 h-72 rounded-full bg-indigo-400/25 blur-3xl" />

          <div className="relative z-10 space-y-6">
            {/* Official CareX Pilot Logo pill */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setCurrentView('landing')}
                className="inline-flex items-center bg-white px-3.5 py-2 rounded-2xl shadow-lg hover:scale-[1.02] transition-transform"
              >
                <img
                  src="/assets/aistudio/CarexPilot__Caring_Connections_in_Motion_b72ae859.png"
                  alt="CareX Pilot"
                  className="h-9 w-auto object-contain"
                />
              </button>
              <button
                type="button"
                onClick={() => setCurrentView('landing')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-full border border-white/15 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to site
              </button>
            </div>

            <div className="space-y-3 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold tracking-wider uppercase text-indigo-200">
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                Smart Caregiving Portal
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                Right Care, Right Time — Built on Verified Trust.
              </h2>
              <p className="text-xs sm:text-sm text-slate-200/85 leading-relaxed">
                Sign in to manage patient care plans, compare transparent match scores, verify credentials, or oversee platform governance.
              </p>
            </div>

            {/* Trendy frosted-glass bento highlight cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 pt-2">
              <div className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-400/20 border border-indigo-300/30 flex items-center justify-center shrink-0">
                  <BadgeCheck className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">AI + Human Verification</h4>
                  <p className="text-[11px] text-slate-200/80 mt-0.5 leading-snug">
                    Private document storage with Gemini extraction and final admin sign-off.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/30 flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Instant Care &amp; Smart Matching</h4>
                  <p className="text-[11px] text-slate-200/80 mt-0.5 leading-snug">
                    Real-time weighted matching, double-booking lock, and ₹99 priority dispatch.
                  </p>
                </div>
              </div>

              <div className="hidden lg:flex rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md p-4 items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-400/20 border border-sky-300/30 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-sky-300" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Bank-Grade Session Security</h4>
                  <p className="text-[11px] text-slate-200/80 mt-0.5 leading-snug">
                    Argon2id hashing, httpOnly sessions, CSRF tokens &amp; strict RBAC.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom live theme picker inside auth panel */}
          <div className="relative z-10 mt-8 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-indigo-200" />
              <span className="text-[11px] font-semibold text-white/80">Theme:</span>
              <div className="flex items-center gap-1.5 ml-1">
                {THEME_DOTS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    onClick={() => setColorTheme(t.id)}
                    className={`w-5 h-5 rounded-full border-2 transition-transform ${
                      colorTheme === t.id
                        ? 'border-white scale-110 shadow-md'
                        : 'border-white/30 hover:scale-105'
                    }`}
                    style={{ backgroundColor: t.dot }}
                    aria-label={`Switch to ${t.label} theme`}
                  />
                ))}
              </div>
            </div>
            <span className="text-[11px] text-white/65 font-medium">MySQL 8.0 Connected</span>
          </div>
        </div>

        {/* RIGHT INTERACTIVE FORM PANEL */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between bg-white">
          <div>
            {/* Top Mode Switcher Pills */}
            {(mode === 'login' || mode === 'register') && (
              <div className="flex items-center justify-between gap-3 mb-7">
                <div className="inline-flex p-1 rounded-2xl bg-slate-100 border border-slate-200/80">
                  <button
                    type="button"
                    data-testid="auth-tab-login"
                    onClick={() => switchMode('login')}
                    className={`px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                      mode === 'login'
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    data-testid="auth-tab-register"
                    onClick={() => switchMode('register')}
                    className={`px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                      mode === 'register'
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {mockBanner?.hasMockServices && (
                  <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Dev Mock Services Active
                  </span>
                )}
              </div>
            )}

            {/* Status / Error Feedback */}
            <div aria-live="polite" className="mb-4 space-y-2">
              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              {successMsg && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p>{successMsg}</p>
                    {signupVerification && (
                      <div
                        data-testid="signup-gemini-verdict"
                        className={`mt-2 p-2.5 rounded-lg border text-[11px] ${
                          signupVerification.geminiCertified
                            ? 'bg-emerald-100/80 border-emerald-300 text-emerald-950'
                            : 'bg-amber-50 border-amber-300 text-amber-950'
                        }`}
                      >
                        <p className="font-bold">
                          {signupVerification.aiRecommendedApprove
                            ? `✓ Gemini AI Check Passed (Recommends Approve · ${signupVerification.authenticityScore ?? 0}%) — Approval Request Sent to Admin`
                            : `Gemini AI Check Complete (Recommends ${String(signupVerification.aiRecommendation || 'manual_review').toUpperCase()}${signupVerification.authenticityScore != null ? ` · ${signupVerification.authenticityScore}%` : ''}) — Sent to Admin for Final Decision`}
                        </p>
                        {signupVerification.summary && (
                          <p className="mt-0.5 font-normal opacity-90">{signupVerification.summary}</p>
                        )}
                      </div>
                    )}
                    {mode !== 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="mt-1.5 underline font-bold text-emerald-800"
                      >
                        Proceed to Sign In →
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <AnimatePresence mode="wait">
              {/* ================= LOGIN FORM ================= */}
              {mode === 'login' && (
                <motion.div
                  key="login"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
                      Welcome Back to CAREX PILOT
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Log in to manage your care, connect with trusted caretakers, and open your personalized dashboard.
                    </p>
                  </div>

                  {/* Trendy 3-Role Selector Pill Bar (UX Hint Only — Server Decides Role) */}
                  <div>
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Select Account Portal
                    </span>
                    <div
                      role="tablist"
                      aria-label="Account portal"
                      className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-slate-100/90 border border-slate-200/80"
                    >
                      {[
                        { id: 'patient' as const, label: 'Patient / Family', Icon: Users, testId: 'login-role-patient' },
                        { id: 'caretaker' as const, label: 'Caretaker', Icon: Stethoscope, testId: 'login-role-caretaker' },
                        { id: 'admin' as const, label: 'Admin', Icon: ShieldCheck, testId: 'login-role-admin' },
                      ].map(({ id, label, Icon, testId }) => {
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
                            className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold transition-all min-h-[42px] ${
                              active
                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                                : 'text-slate-600 hover:text-slate-950 hover:bg-white/70'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {roleHint === 'admin' && (
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        Administrator accounts are provisioned via CLI (<code className="px-1.5 py-0.5 rounded bg-slate-100 font-mono text-slate-700">npm run admin:create</code>).
                      </p>
                    )}
                  </div>

                  <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
                    <div className="space-y-1.5">
                      <label htmlFor="login-email" className="block text-xs font-bold text-slate-700">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="login-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all text-slate-900 placeholder:text-slate-400"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor="login-password" className="block text-xs font-bold text-slate-700">
                          Password
                        </label>
                        <button
                          type="button"
                          data-testid="login-forgot-link"
                          onClick={() => switchMode('forgot')}
                          className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          className="w-full pl-10 pr-11 py-3 text-sm rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all text-slate-900 placeholder:text-slate-400"
                        />
                        <button
                          type="button"
                          data-testid="login-password-toggle"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword((p) => !p)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        data-testid="login-remember-me"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Keep me signed in for 30 days
                    </label>

                    <button
                      type="submit"
                      disabled={submitting}
                      data-testid="login-submit"
                      className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Signing in securely...
                        </>
                      ) : (
                        <>
                          <span>Sign In to Dashboard</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>

                  <p className="text-center text-xs text-slate-500 pt-1">
                    Don&apos;t have an account yet?{' '}
                    <button
                      type="button"
                      data-testid="login-register-link"
                      onClick={() => switchMode('register')}
                      className="font-bold text-indigo-600 hover:text-indigo-800 underline underline-offset-2"
                    >
                      Create free account
                    </button>
                  </p>
                </motion.div>
              )}

              {/* ================= REGISTER FORM ================= */}
              {mode === 'register' && (
                <motion.div
                  key="register"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5"
                >
                  <div>
                    <h1 className="text-2xl font-black text-slate-950 tracking-tight">
                      Create your CAREX PILOT account
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Join as a family booking care or as a professional caregiver.
                    </p>
                  </div>

                  {/* Public signup: Patient & Caretaker ONLY (NO Admin option!) */}
                  <div className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-slate-100 border border-slate-200/80">
                    <button
                      type="button"
                      data-testid="register-role-patient"
                      onClick={() => setRegRole('patient')}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
                        regRole === 'patient'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-950 hover:bg-white/70'
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      Patient / Family
                    </button>
                    <button
                      type="button"
                      data-testid="register-role-caretaker"
                      onClick={() => setRegRole('caretaker')}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
                        regRole === 'caretaker'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-950 hover:bg-white/70'
                      }`}
                    >
                      <Stethoscope className="w-4 h-4" />
                      Caretaker / Nurse
                    </button>
                  </div>

                  <form onSubmit={handleRegisterSubmit} className="space-y-3.5" noValidate>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={regForm.fullName}
                          onChange={(e) => setRegForm((p) => ({ ...p, fullName: e.target.value }))}
                          placeholder="Enter full name"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                        />
                        {fieldErrors.fullName && <p className="text-[11px] text-rose-600 mt-0.5">{fieldErrors.fullName}</p>}
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Email *</label>
                        <input
                          type="email"
                          required
                          value={regForm.email}
                          onChange={(e) => setRegForm((p) => ({ ...p, email: e.target.value }))}
                          placeholder="you@example.com"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                        />
                        {fieldErrors.email && <p className="text-[11px] text-rose-600 mt-0.5">{fieldErrors.email}</p>}
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Phone</label>
                        <div className="relative">
                          <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            value={regForm.phone}
                            onChange={(e) => setRegForm((p) => ({ ...p, phone: e.target.value }))}
                            placeholder="+91 98765 43210"
                            className="w-full pl-8 pr-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">City *</label>
                        <div className="relative">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            value={regForm.city}
                            onChange={(e) => setRegForm((p) => ({ ...p, city: e.target.value }))}
                            placeholder="Bengaluru"
                            className="w-full pl-8 pr-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Password *</label>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={regForm.password}
                          onChange={(e) => setRegForm((p) => ({ ...p, password: e.target.value }))}
                          placeholder="Min 8 chars, letters + numbers"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                        />
                        {regForm.password && (
                          <div className="flex gap-1 mt-1.5">
                            {[1, 2, 3, 4].map((lvl) => (
                              <span
                                key={lvl}
                                className={`h-1 flex-1 rounded-full ${
                                  pwStrength >= lvl
                                    ? pwStrength >= 3
                                      ? 'bg-emerald-500'
                                      : 'bg-amber-500'
                                    : 'bg-slate-200'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                        {fieldErrors.password && <p className="text-[11px] text-rose-600 mt-0.5">{fieldErrors.password}</p>}
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Confirm Password *</label>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={regForm.confirmPassword}
                          onChange={(e) => setRegForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                          placeholder="Re-enter password"
                          className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                        />
                        {fieldErrors.confirmPassword && <p className="text-[11px] text-rose-600 mt-0.5">{fieldErrors.confirmPassword}</p>}
                      </div>
                    </div>

                    {regRole === 'patient' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Age (Years)</label>
                          <input
                            type="number"
                            min={0}
                            max={120}
                            value={regForm.age}
                            onChange={(e) => setRegForm((p) => ({ ...p, age: e.target.value }))}
                            placeholder="e.g. 68"
                            className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Area / Neighbourhood</label>
                          <input
                            type="text"
                            value={regForm.area}
                            onChange={(e) => setRegForm((p) => ({ ...p, area: e.target.value }))}
                            placeholder="Indiranagar"
                            className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Emergency Contact *</label>
                          <input
                            type="text"
                            value={regForm.emergencyContact}
                            onChange={(e) => setRegForm((p) => ({ ...p, emergencyContact: e.target.value }))}
                            placeholder="Guardian name & phone"
                            className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Years Experience</label>
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            value={regForm.experienceYears}
                            onChange={(e) => setRegForm((p) => ({ ...p, experienceYears: e.target.value }))}
                            className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Skills (comma separated)</label>
                          <input
                            type="text"
                            value={regForm.skills}
                            onChange={(e) => setRegForm((p) => ({ ...p, skills: e.target.value }))}
                            placeholder="Elderly Care, Medication Assistance"
                            className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Qualifications</label>
                          <input
                            type="text"
                            value={regForm.qualifications}
                            onChange={(e) => setRegForm((p) => ({ ...p, qualifications: e.target.value }))}
                            placeholder="B.Sc Nursing, Geriatric Care Diploma"
                            className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                          />
                        </div>

                        {/* COMPULSORY CERTIFICATE UPLOAD ON SIGN UP FOR GEMINI AI VERIFICATION */}
                        <div className="sm:col-span-2 p-3.5 rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
                              <FileText className="w-4 h-4 text-indigo-600" />
                              Upload Qualification Certificate (Compulsory) *
                            </label>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                              Verified by Gemini AI
                            </span>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">Certificate Type</label>
                            <select
                              value={regForm.documentType}
                              onChange={(e) => setRegForm((p) => ({ ...p, documentType: e.target.value }))}
                              data-testid="register-cert-type"
                              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white outline-none focus:border-indigo-500"
                            >
                              <option value="caregiving_certificate">Caregiving Certificate</option>
                              <option value="degree_certificate">Nursing / Medical Degree Certificate</option>
                              <option value="training_certificate">First Aid / BLS Training Certificate</option>
                              <option value="experience_certificate">Hospital / Clinical Experience Certificate</option>
                              <option value="id_proof">Government ID Proof</option>
                            </select>
                          </div>

                          <div
                            onClick={() => certInputRef.current?.click()}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') certInputRef.current?.click();
                            }}
                            data-testid="register-cert-dropzone"
                            className={`cursor-pointer p-4 rounded-xl border-2 border-dashed text-center transition-colors ${
                              certificateFile
                                ? 'border-emerald-500 bg-emerald-50/70'
                                : 'border-indigo-300 bg-white hover:border-indigo-500'
                            }`}
                          >
                            <input
                              ref={certInputRef}
                              type="file"
                              required
                              accept=".pdf,.jpg,.jpeg,.png"
                              data-testid="register-cert-input"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0] || null;
                                setCertificateFile(f);
                                if (f) {
                                  setFieldErrors((prev) => {
                                    const next = { ...prev };
                                    delete next.certificate;
                                    return next;
                                  });
                                }
                              }}
                            />
                            <div className="flex flex-col items-center gap-1">
                              <Upload className={`w-5 h-5 ${certificateFile ? 'text-emerald-600' : 'text-indigo-600'}`} />
                              <p className="text-xs font-bold text-slate-900">
                                {certificateFile
                                  ? `Selected: ${certificateFile.name} (${(certificateFile.size / 1024).toFixed(1)} KB)`
                                  : 'Click here to upload your certificate (PDF, JPG, or PNG)'}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                Max 5 MB · Step 1: Gemini AI inspects your certificate. Step 2: Request is sent to the Administrator for final approval.
                              </p>
                            </div>
                          </div>
                          {fieldErrors.certificate && (
                            <p className="text-[11px] font-semibold text-rose-600">{fieldErrors.certificate}</p>
                          )}
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      data-testid="register-submit"
                      className="w-full py-3.5 px-5 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {regRole === 'caretaker'
                            ? 'Uploading & Verifying Certificate with Gemini AI...'
                            : 'Creating Account...'}
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-4 h-4" />
                          <span>Create {regRole === 'caretaker' ? 'Caretaker' : 'Patient'} Account</span>
                        </>
                      )}
                    </button>
                  </form>
                </motion.div>
              )}

              {/* ================= FORGOT PASSWORD ================= */}
              {mode === 'forgot' && (
                <motion.div
                  key="forgot"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-5"
                >
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                  </button>
                  <div>
                    <h1 className="text-2xl font-black text-slate-950">Reset your password</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Enter your account email and we will send a single-use reset link valid for 30 minutes.
                    </p>
                  </div>
                  <form onSubmit={handleForgotSubmit} className="space-y-4">
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-indigo-500 outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      data-testid="forgot-submit"
                      className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2"
                    >
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                      Send Reset Link
                    </button>
                  </form>
                </motion.div>
              )}

              {/* ================= RESET PASSWORD ================= */}
              {mode === 'reset' && (
                <motion.div
                  key="reset"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-5"
                >
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                  </button>
                  <div>
                    <h1 className="text-2xl font-black text-slate-950">Choose a new password</h1>
                    <p className="text-xs text-slate-500 mt-1">
                      All existing sessions will be signed out once updated.
                    </p>
                  </div>
                  <form onSubmit={handleResetSubmit} className="space-y-3.5">
                    {!resetToken && (
                      <input
                        type="text"
                        required
                        value={resetToken}
                        onChange={(e) => setResetToken(e.target.value)}
                        placeholder="Paste reset token"
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50"
                      />
                    )}
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 8 chars, letters + numbers)"
                      className="w-full px-3.5 py-3 text-sm rounded-xl border border-slate-200 bg-slate-50"
                    />
                    <input
                      type="password"
                      required
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="w-full px-3.5 py-3 text-sm rounded-xl border border-slate-200 bg-slate-50"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      data-testid="reset-submit"
                      className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm"
                    >
                      {submitting ? 'Updating...' : 'Update Password'}
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mandatory Security & Owner Email Notification Notice */}
          <div className="mt-8 pt-4 border-t border-slate-100 space-y-2">
            <p className="text-[11px] text-slate-500 leading-relaxed">
              For security, CAREX PILOT records sign-in activity and notifies the platform owner.{' '}
              <button
                type="button"
                onClick={() => setShowPrivacyInfo((p) => !p)}
                className="font-semibold text-indigo-600 hover:underline"
              >
                {showPrivacyInfo ? 'Hide details' : 'Privacy details'}
              </button>
            </p>
            {showPrivacyInfo && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                Sign-in notifications include account role, email, coarse network prefix, device label, and timestamp. Passwords are stored exclusively as Argon2id hashes — CAREX PILOT never emails, logs, or exposes passwords, hashes, reset links, or session tokens to the platform owner.
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
