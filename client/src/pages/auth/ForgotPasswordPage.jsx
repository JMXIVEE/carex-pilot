import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '../../components/shared/BrandMark';
import { Button } from '../../components/ui/Button';
import { Alert, Card } from '../../components/ui/Feedback';
import { Input } from '../../components/ui/Input';
import { apiRequest } from '../../lib/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!email.trim()) {
      setError('Enter your email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
      });
      setMessage(res.message);
    } catch (err) {
      setError(err.message || 'Could not process reset request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-warm flex items-center justify-center p-6">
      <Card className="w-full max-w-md p-8 rounded-panel shadow-soft">
        <BrandMark showTagline />
        <h1 className="mt-6 font-display text-2xl font-bold text-darkest">Reset your password</h1>
        <p className="mt-2 text-sm text-muted">
          Enter the email linked to your account. If an account exists, we will send a single-use reset link.
        </p>

        <div aria-live="polite" className="mt-4 space-y-2">
          {error && <Alert variant="error" role="alert">{error}</Alert>}
          {message && <Alert variant="success" role="status">{message}</Alert>}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          <Input
            label="Email address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <Button type="submit" loading={submitting} data-testid="forgot-submit" className="w-full">
            {submitting ? 'Sending link...' : 'Send reset link'}
          </Button>
        </form>

        <Link
          to="/login"
          data-testid="forgot-back-link"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-forest hover:text-midgreen"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to login
        </Link>
      </Card>
    </main>
  );
}
