import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '../../components/shared/BrandMark';
import { Button } from '../../components/ui/Button';
import { Alert, Card } from '../../components/ui/Feedback';
import { Input } from '../../components/ui/Input';
import { apiRequest } from '../../lib/api';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError('Reset token is missing from the link.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: { token, password, confirmPassword },
      });
      setMessage(res.message);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-warm flex items-center justify-center p-6">
      <Card className="w-full max-w-md p-8 rounded-panel shadow-soft">
        <BrandMark showTagline />
        <h1 className="mt-6 font-display text-2xl font-bold text-darkest">Choose a new password</h1>
        <p className="mt-2 text-sm text-muted">
          Use at least 8 characters including letters and numbers. All prior sessions will be signed out.
        </p>

        <div aria-live="polite" className="mt-4 space-y-2">
          {error && <Alert variant="error" role="alert">{error}</Alert>}
          {message && (
            <Alert variant="success" role="status">
              {message}{' '}
              <Link to="/login" className="font-semibold underline">
                Log in now
              </Link>
            </Alert>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <Input
            label="New password"
            type="password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Input
            label="Confirm new password"
            type="password"
            required
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <Button type="submit" loading={submitting} data-testid="reset-submit" className="w-full">
            {submitting ? 'Updating...' : 'Update password'}
          </Button>
        </form>

        <Link
          to="/login"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-midgreen"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to login
        </Link>
      </Card>
    </main>
  );
}
