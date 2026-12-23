import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  CalendarCheck2,
  Clock,
  CreditCard,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Alert, Badge, Card } from '../../components/ui/Feedback';
import { Input, Textarea } from '../../components/ui/Input';
import { apiRequest } from '../../lib/api';

const FAQS = [
  {
    q: 'How are caretakers verified on CAREX PILOT?',
    a: 'Caretakers upload certificates and ID proofs in PDF, JPG, or PNG format. Files are analyzed by Gemini AI (or labelled mock mode without an API key) to highlight extracted fields and potential issues, then reviewed by an administrator who makes the final decision.',
  },
  {
    q: 'Is Instant Care an emergency medical service?',
    a: 'No. Instant Care (₹99) prioritizes nearby caretaker requests for urgent caregiving support, and availability is not guaranteed. For medical emergencies, call 112 or 108 immediately.',
  },
  {
    q: 'When do I pay for an appointment?',
    a: 'Normal bookings are confirmed when the caretaker accepts unless the platform enables payment-at-booking. Instant Care (₹99) and paid subscriptions (Premium ₹199/month, Family Care ₹499/month) require verified payment.',
  },
  {
    q: 'How is my home address protected?',
    a: 'Public profiles and search results show only approximate area names and distance. Your exact street address is visible only to you and to a caretaker after they accept your booking.',
  },
];

export function HomePage() {
  const [showcase, setShowcase] = useState({ caretakers: [], testimonials: [] });
  const [contact, setContact] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactSending, setContactSending] = useState(false);
  const [contactStatus, setContactStatus] = useState(null);

  useEffect(() => {
    apiRequest('/public/showcase')
      .then((res) => setShowcase(res))
      .catch(() => {});
  }, []);

  async function handleContactSubmit(e) {
    e.preventDefault();
    setContactStatus(null);
    setContactSending(true);
    try {
      const res = await apiRequest('/contact', { method: 'POST', body: contact });
      setContactStatus({ type: 'success', text: res.message });
      setContact({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setContactStatus({ type: 'error', text: err.message || 'Could not send message.' });
    } finally {
      setContactSending(false);
    }
  }

  return (
    <PublicLayout>
      {/* HERO (asymmetrical editorial split, flat grounds, no generic template) */}
      <section className="mx-auto max-w-7xl px-4 pt-10 pb-14 sm:px-6 lg:pt-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <Badge variant="mint">Discover · Verify · Connect</Badge>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-darkest leading-[1.08]">
              Find the Right Care, Right When You Need It.
            </h1>
            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-muted">
              CAREX PILOT connects patients and families with suitable, trusted caretakers through smart matching, secure booking, AI-assisted verification, and personalized care coordination.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/caretakers">
                <Button size="lg" data-testid="hero-find-caretaker">
                  Find a Caretaker
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="secondary" size="lg" data-testid="hero-become-caretaker">
                  Become a Caretaker
                </Button>
              </Link>
            </div>
            <div className="flex flex-wrap gap-6 pt-2 text-xs font-medium text-muted">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-forest" aria-hidden="true" />
                Admin-reviewed credentials
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-forest" aria-hidden="true" />
                Transparent match breakdown
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-forest" aria-hidden="true" />
                Exact addresses kept private
              </span>
            </div>
          </div>

          {/* Live Caretaker Preview Panel */}
          <div className="lg:col-span-5 rounded-panel bg-forest p-6 text-white space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-widest text-sage">
                Verified Caretakers
              </p>
              <Link to="/caretakers" className="text-xs font-medium text-mint underline">
                View all
              </Link>
            </div>

            {showcase.caretakers.length === 0 ? (
              <div className="rounded-card border border-mint/20 bg-darkest/50 p-5 text-sm text-mint/85">
                No verified caretakers are listed yet. Register as a caretaker and complete admin verification to appear here.
              </div>
            ) : (
              <div className="space-y-3">
                {showcase.caretakers.slice(0, 3).map((ct) => (
                  <Link
                    key={ct.id}
                    to={`/caretakers/${ct.id}`}
                    className="cx-interactive block rounded-card border border-mint/15 bg-white/95 p-4 text-charcoal hover:border-sage"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display font-bold text-darkest">{ct.fullName}</p>
                        <p className="text-xs text-muted">
                          {[ct.area, ct.city].filter(Boolean).join(', ')} · {ct.experienceYears} yrs exp
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant="mint">
                          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                          Verified
                        </Badge>
                        {ct.isDemo && <Badge variant="amber">Demo data</Badge>}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="font-semibold text-forest tabular-nums">
                        ₹{ct.hourlyRateInr}/hr
                      </span>
                      <span className="inline-flex items-center gap-1 text-muted">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {ct.isAvailableNow ? 'Available' : 'Scheduled'}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 1. Why Choose CAREX PILOT + 2. How It Works */}
      <section className="bg-white border-y border-line py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-brand">
              Why Choose CAREX PILOT
            </p>
            <h2 className="font-display text-3xl font-bold text-darkest">
              Built around three operations: Discover, Verify, Connect.
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              Every score, status, review, and verification badge comes from stored records—never guessed numbers or unverified listings.
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { step: '01', title: 'Set requirements', desc: 'Share care type, required skills, timing, and preferred area for one or more patients.' },
              { step: '02', title: 'Review matches', desc: 'Compare caretakers with a 0–100 breakdown explaining why each person fits.' },
              { step: '03', title: 'Book & coordinate', desc: 'Send a request, track status changes, and leave a review once care is completed.' },
            ].map((item) => (
              <div key={item.step} className="rounded-card border border-line bg-warm p-5 space-y-2">
                <span className="font-display text-xs font-bold text-teal-brand tabular-nums">
                  STEP {item.step}
                </span>
                <h3 className="font-display text-base font-bold text-darkest">{item.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Smart Matching & 4. Verified Caretakers (asymmetric bento) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 p-7 rounded-panel space-y-4">
          <div className="flex items-center gap-2 text-forest">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-darkest">Smart Caretaker Matching</h2>
          </div>
          <p className="text-sm text-muted leading-relaxed">
            Our backend ranks active caretakers with weighted criteria. When a criterion lacks data, it is flagged as insufficient data and the remaining weights are renormalized cleanly.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {[
              ['Care Type', '30%'],
              ['Skills', '20%'],
              ['Experience', '15%'],
              ['Availability', '15%'],
              ['Location', '10%'],
              ['Rating', '5%'],
              ['Verification', '5%'],
            ].map(([label, wt]) => (
              <div key={label} className="rounded-ctrl bg-warm border border-line px-3 py-2 flex items-center justify-between">
                <span className="font-medium text-charcoal">{label}</span>
                <span className="font-bold text-forest tabular-nums">{wt}</span>
              </div>
            ))}
          </div>
        </Card>

        <div className="lg:col-span-5 rounded-panel bg-darkest p-7 text-white space-y-4">
          <div className="flex items-center gap-2 text-sage">
            <BadgeCheck className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold">Verified Caretakers</h2>
          </div>
          <p className="text-sm text-mint/85 leading-relaxed">
            Caretakers upload PDF, JPG, or PNG certificates and ID proofs into private storage outside any public folder. AI analysis assists administrators—final approval is always human.
          </p>
          <Link to="/caretakers" className="inline-block">
            <Button variant="sage" size="sm">Browse verified profiles</Button>
          </Link>
        </div>
      </section>

      {/* 5–10 Platform Modules Grid */}
      <section className="bg-white border-y border-line py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              Icon: Zap,
              title: 'Instant Care (₹99)',
              desc: 'Priority matching for urgent requests with a clear 15-minute window and refund rule. Not an emergency medical service.',
            },
            {
              Icon: Bot,
              title: 'CareX AI Assistant',
              desc: 'Platform and general caregiving guidance for Premium and Family Care subscribers with strict medical-safety guardrails.',
            },
            {
              Icon: CalendarCheck2,
              title: 'Appointment Booking',
              desc: 'Server-enforced status workflow with database-level double-booking protection under concurrent requests.',
            },
            {
              Icon: CreditCard,
              title: 'Secure Payments',
              desc: 'Backend-created orders, server signature checks, idempotent webhooks, retry loop on failures, and copyable receipts.',
            },
            {
              Icon: Star,
              title: 'Ratings & Reviews',
              desc: 'Five-category reviews restricted strictly to completed appointments—one review per booking, moderated by admins.',
            },
            {
              Icon: ShieldCheck,
              title: 'Privacy & Access Control',
              desc: 'Argon2id hashing, CSRF protection, role-based access control, and masked public locations until a booking is accepted.',
            },
          ].map(({ Icon, title, desc }) => (
            <div key={title} className="rounded-card border border-line bg-warm p-5 space-y-2">
              <div className="h-10 w-10 rounded-ctrl bg-forest text-mint flex items-center justify-center">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-bold text-darkest">{title}</h3>
              <p className="text-sm text-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Subscription Plans Snapshot */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-brand">
              Pricing
            </p>
            <h2 className="font-display text-3xl font-bold text-darkest">Simple monthly plans</h2>
          </div>
          <Link to="/pricing">
            <Button variant="secondary" size="sm">Compare all plans</Button>
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { name: 'Free', price: '₹0', sub: 'Basic search, profile view, 5 smart matches/day' },
            { name: 'Premium', price: '₹199/mo', sub: 'Unlimited searches, priority matching, AI Assistant', highlight: true },
            { name: 'Family Care', price: '₹499/mo', sub: 'Up to 6 patient profiles, priority matching, support' },
          ].map((plan) => (
            <div
              key={plan.name}
              className={
                plan.highlight
                  ? 'rounded-card bg-forest p-6 text-white space-y-2'
                  : 'rounded-card border border-line bg-white p-6 space-y-2'
              }
            >
              <p className={`text-sm font-semibold ${plan.highlight ? 'text-sage' : 'text-teal-brand'}`}>
                {plan.name}
              </p>
              <p className="font-display text-3xl font-bold tabular-nums">{plan.price}</p>
              <p className={`text-sm ${plan.highlight ? 'text-mint/85' : 'text-muted'}`}>
                {plan.sub}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 11. Testimonials (REAL reviews only — omitted if none exist!) */}
      {showcase.testimonials.length > 0 && (
        <section className="bg-white border-y border-line py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
            <h2 className="font-display text-3xl font-bold text-darkest">Recent patient reviews</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {showcase.testimonials.map((t) => (
                <Card key={t.id} className="p-5 space-y-2">
                  <p className="text-sm font-semibold text-forest">{Number(t.score).toFixed(1)} / 5</p>
                  <p className="text-sm text-charcoal leading-relaxed">{t.comment}</p>
                  <p className="text-xs font-medium text-muted">— {t.author}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 12. FAQs + 13. Working Contact Form */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-display text-3xl font-bold text-darkest">Frequently asked questions</h2>
          <div className="space-y-3">
            {FAQS.map((item) => (
              <details key={item.q} className="rounded-card border border-line bg-white p-4">
                <summary className="cursor-pointer font-display text-sm font-semibold text-darkest">
                  {item.q}
                </summary>
                <p className="mt-2 text-sm text-muted leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>

        <Card className="lg:col-span-6 p-6 rounded-panel space-y-4">
          <h2 className="font-display text-2xl font-bold text-darkest">Contact our team</h2>
          <p className="text-sm text-muted">
            Questions about caregiving support, onboarding, or accounts? Send us a message directly.
          </p>
          {contactStatus && (
            <Alert variant={contactStatus.type === 'success' ? 'success' : 'error'}>
              {contactStatus.text}
            </Alert>
          )}
          <form onSubmit={handleContactSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Your name"
                required
                value={contact.name}
                onChange={(e) => setContact((p) => ({ ...p, name: e.target.value }))}
              />
              <Input
                label="Email"
                type="email"
                required
                value={contact.email}
                onChange={(e) => setContact((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <Input
              label="Subject"
              required
              value={contact.subject}
              onChange={(e) => setContact((p) => ({ ...p, subject: e.target.value }))}
            />
            <Textarea
              label="Message"
              rows={3}
              required
              value={contact.message}
              onChange={(e) => setContact((p) => ({ ...p, message: e.target.value }))}
            />
            <Button type="submit" loading={contactSending} data-testid="home-contact-submit">
              {contactSending ? 'Sending...' : 'Send message'}
            </Button>
          </form>
        </Card>
      </section>
    </PublicLayout>
  );
}
