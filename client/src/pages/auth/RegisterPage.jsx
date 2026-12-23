import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Stethoscope, Users } from 'lucide-react';
import { OrganicLeafVisual } from '../../components/auth/OrganicLeafVisual';
import { BrandMark } from '../../components/shared/BrandMark';
import { MockModeBanner } from '../../components/shared/MockModeBanner';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/cn';

const INITIAL_FORM = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  age: '',
  gender: '',
  address: '',
  area: '',
  city: '',
  emergencyContact: '',
  experienceYears: '0',
  skills: '',
  qualifications: '',
  certifications: '',
  languages: '',
  serviceLocation: '',
  about: '',
};

export function RegisterPage() {
  const { register, mockBanner } = useAuth();
  // Public registration supports ONLY patient and caretaker — NEVER admin.
  const [role, setRole] = useState('patient');
  const [form, setForm] = useState(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState('');

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSuccessMessage('');

    if (form.password !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: 'Passwords do not match' });
      setError('Please check the highlighted fields.');
      return;
    }

    const payload =
      role === 'patient'
        ? {
            role: 'patient',
            fullName: form.fullName,
            email: form.email,
            phone: form.phone,
            password: form.password,
            confirmPassword: form.confirmPassword,
            age: form.age ? Number(form.age) : null,
            gender: form.gender,
            address: form.address,
            area: form.area,
            city: form.city,
            emergencyContact: form.emergencyContact,
          }
        : {
            role: 'caretaker',
            fullName: form.fullName,
            email: form.email,
            phone: form.phone,
            password: form.password,
            confirmPassword: form.confirmPassword,
            gender: form.gender,
            experienceYears: Number(form.experienceYears || 0),
            skills: form.skills,
            qualifications: form.qualifications,
            certifications: form.certifications,
            languages: form.languages,
            serviceLocation: form.serviceLocation,
            area: form.area,
            city: form.city,
            about: form.about,
          };

    setSubmitting(true);
    try {
      const res = await register(payload);
      setSuccessMessage(res.message);
      setForm(INITIAL_FORM);
    } catch (err) {
      setError(err.message || 'Could not complete registration.');
      if (Array.isArray(err.details)) {
        const mapped = {};
        for (const item of err.details) {
          mapped[item.field] = item.message;
        }
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-warm flex flex-col">
      <MockModeBanner mockBanner={mockBanner} />

      <main className="flex-1 flex items-center justify-center p-0 sm:p-6 lg:p-10">
        <div className="w-full max-w-6xl bg-white sm:rounded-panel sm:border sm:border-line sm:shadow-soft overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 sm:p-10">
            <div className="flex items-center justify-between">
              <Link to="/login">
                <BrandMark showTagline />
              </Link>
              <Link
                to="/login"
                data-testid="register-login-link"
                className="text-sm font-semibold text-forest hover:text-midgreen underline underline-offset-2"
              >
                Sign in
              </Link>
            </div>

            <div className="mt-6">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-darkest">
                Create your CAREX PILOT account
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                Choose whether you are booking care or applying as a caretaker.
              </p>
            </div>

            {/* Public role switch: Patient/Guardian and Caretaker only */}
            <div
              role="tablist"
              aria-label="Registration account type"
              className="mt-5 grid grid-cols-2 gap-2 rounded-ctrl bg-warm p-1 border border-line"
            >
              <button
                type="button"
                role="tab"
                aria-selected={role === 'patient'}
                data-testid="register-role-patient"
                onClick={() => {
                  setRole('patient');
                  setError('');
                  setFieldErrors({});
                }}
                className={cn(
                  'cx-interactive flex items-center justify-center gap-2 rounded-[8px] px-3 py-2.5 min-h-[44px] text-sm font-semibold',
                  role === 'patient'
                    ? 'bg-forest text-white shadow-sm'
                    : 'text-charcoal hover:bg-mint/45'
                )}
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                Patient / Guardian
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={role === 'caretaker'}
                data-testid="register-role-caretaker"
                onClick={() => {
                  setRole('caretaker');
                  setError('');
                  setFieldErrors({});
                }}
                className={cn(
                  'cx-interactive flex items-center justify-center gap-2 rounded-[8px] px-3 py-2.5 min-h-[44px] text-sm font-semibold',
                  role === 'caretaker'
                    ? 'bg-forest text-white shadow-sm'
                    : 'text-charcoal hover:bg-mint/45'
                )}
              >
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                Caretaker
              </button>
            </div>

            <div aria-live="polite" className="mt-4 space-y-2">
              {error && (
                <Alert variant="error" role="alert">
                  {error}
                </Alert>
              )}
              {successMessage && (
                <Alert variant="success" role="status" title="Request received">
                  {successMessage}{' '}
                  <Link to="/login" className="font-semibold underline">
                    Go to Login
                  </Link>
                </Alert>
              )}
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full name"
                  name="fullName"
                  required
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  error={fieldErrors.fullName}
                  placeholder="Enter full name"
                />
                <Input
                  label="Email address"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  error={fieldErrors.email}
                  placeholder="you@example.com"
                />
                <Input
                  label="Phone number"
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  error={fieldErrors.phone}
                  placeholder="+91 98765 43210"
                />
                <Input
                  label="City"
                  name="city"
                  required
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  error={fieldErrors.city}
                  placeholder="Bengaluru"
                />
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="new-password"
                  required
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  error={fieldErrors.password}
                  hint="Minimum 8 characters with letters and numbers"
                  rightSlot={
                    <button
                      type="button"
                      data-testid="register-password-toggle"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="cx-interactive flex h-9 w-9 items-center justify-center rounded-ctrl text-muted hover:bg-warm"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                />
                <Input
                  label="Confirm password"
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  autoComplete="new-password"
                  required
                  value={form.confirmPassword}
                  onChange={(e) => updateField('confirmPassword', e.target.value)}
                  error={fieldErrors.confirmPassword}
                  placeholder="Re-enter password"
                />
                <Select
                  label="Gender"
                  name="gender"
                  value={form.gender}
                  onChange={(e) => updateField('gender', e.target.value)}
                >
                  <option value="">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="non-binary">Non-binary</option>
                </Select>
                <Input
                  label="Area / Neighbourhood"
                  name="area"
                  value={form.area}
                  onChange={(e) => updateField('area', e.target.value)}
                  placeholder="Indiranagar"
                />
              </div>

              {role === 'patient' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <Input
                    label="Patient age"
                    type="number"
                    min="0"
                    max="120"
                    name="age"
                    value={form.age}
                    onChange={(e) => updateField('age', e.target.value)}
                    placeholder="e.g. 68"
                  />
                  <Input
                    label="Emergency contact"
                    name="emergencyContact"
                    value={form.emergencyContact}
                    onChange={(e) => updateField('emergencyContact', e.target.value)}
                    placeholder="Name & phone"
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="Address (kept private)"
                      name="address"
                      value={form.address}
                      onChange={(e) => updateField('address', e.target.value)}
                      placeholder="Street / apartment (only shown to accepted caretakers)"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <Input
                    label="Experience (years)"
                    type="number"
                    min="0"
                    max="60"
                    step="0.5"
                    name="experienceYears"
                    value={form.experienceYears}
                    onChange={(e) => updateField('experienceYears', e.target.value)}
                  />
                  <Input
                    label="Languages (comma separated)"
                    name="languages"
                    value={form.languages}
                    onChange={(e) => updateField('languages', e.target.value)}
                    placeholder="English, Hindi, Kannada"
                  />
                  <Input
                    label="Skills (comma separated)"
                    name="skills"
                    value={form.skills}
                    onChange={(e) => updateField('skills', e.target.value)}
                    placeholder="Elderly Care, Medication Assistance"
                  />
                  <Input
                    label="Qualifications (comma separated)"
                    name="qualifications"
                    value={form.qualifications}
                    onChange={(e) => updateField('qualifications', e.target.value)}
                    placeholder="B.Sc. Nursing, Geriatric Care"
                  />
                  <Input
                    label="Certifications (comma separated)"
                    name="certifications"
                    value={form.certifications}
                    onChange={(e) => updateField('certifications', e.target.value)}
                    placeholder="First Aid, BLS"
                  />
                  <Input
                    label="Service location"
                    name="serviceLocation"
                    value={form.serviceLocation}
                    onChange={(e) => updateField('serviceLocation', e.target.value)}
                    placeholder="East Bengaluru"
                  />
                  <div className="sm:col-span-2">
                    <Textarea
                      label="About you"
                      name="about"
                      rows={3}
                      value={form.about}
                      onChange={(e) => updateField('about', e.target.value)}
                      placeholder="Share your caregiving focus and experience."
                      hint="New caretaker accounts start with status Pending until documents are reviewed by an administrator."
                    />
                  </div>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                loading={submitting}
                data-testid="register-submit"
                className="w-full"
              >
                {submitting ? 'Creating account...' : 'Create Account'}
              </Button>
            </form>

            <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">
              For security, CAREX PILOT records sign-in activity and notifies the platform owner.{' '}
              <Link to="/privacy" className="underline hover:text-forest">
                Privacy notice
              </Link>
              .
            </p>
          </div>

          <div className="hidden lg:block lg:col-span-5">
            <OrganicLeafVisual />
          </div>
        </div>
      </main>
    </div>
  );
}
