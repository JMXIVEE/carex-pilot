import { useState } from 'react';
import { Mail, MapPin, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Alert, Card } from '../../components/ui/Feedback';
import { Input, Textarea } from '../../components/ui/Input';
import { apiRequest } from '../../lib/api';

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(null);
    setLoading(true);
    try {
      const res = await apiRequest('/contact', { method: 'POST', body: form });
      setStatus({ variant: 'success', text: res.message });
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setStatus({ variant: 'error', text: err.message || 'Could not submit your message.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-brand">Contact Us</p>
          <h1 className="font-display text-4xl font-bold text-darkest">Get in touch with CAREX PILOT</h1>
          <p className="text-sm leading-relaxed text-muted">
            Messages are validated, rate-limited, and stored securely in our database for the platform team to review.
          </p>
          <div className="space-y-3 text-sm text-charcoal pt-2">
            <p className="flex items-center gap-2.5"><Mail className="h-4 w-4 text-forest" /> Support &amp; onboarding inquiries</p>
            <p className="flex items-center gap-2.5"><MapPin className="h-4 w-4 text-forest" /> Care coordination across India</p>
            <p className="flex items-center gap-2.5"><ShieldCheck className="h-4 w-4 text-forest" /> Never send passwords or payment card details</p>
          </div>
        </div>

        <Card className="lg:col-span-7 p-6 sm:p-8 rounded-panel space-y-4">
          {status && <Alert variant={status.variant}>{status.text}</Alert>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full name"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
              <Input
                label="Email address"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <Input
              label="Subject"
              required
              value={form.subject}
              onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
            />
            <Textarea
              label="Message"
              rows={5}
              required
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
            />
            <Button type="submit" loading={loading} data-testid="contact-submit" className="w-full sm:w-auto">
              {loading ? 'Sending...' : 'Send Message'}
            </Button>
          </form>
        </Card>
      </section>
    </PublicLayout>
  );
}
