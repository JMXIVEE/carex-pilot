import { Link } from 'react-router-dom';
import {
  Activity,
  HeartHandshake,
  Home,
  Pill,
  ShieldCheck,
  Smile,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Feedback';

export function AboutPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-brand">About Us</p>
          <h1 className="font-display text-4xl font-bold text-darkest">
            Organized, trustworthy home care coordination.
          </h1>
          <p className="text-base leading-relaxed text-muted">
            CAREX PILOT brings patients, guardians, and professional caretakers into one structured platform—replacing unverified referrals with transparent matching, administrator-reviewed documents, and clear booking records.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { title: 'Discover', desc: 'Rank verified caretakers using explicit, renormalized scoring criteria.' },
            { title: 'Verify', desc: 'Store uploaded credentials privately with AI-assisted review and human approval.' },
            { title: 'Connect', desc: 'Coordinate bookings, Instant Care, subscriptions, and post-care reviews.' },
          ].map((c) => (
            <Card key={c.title} className="p-5 space-y-1.5">
              <h2 className="font-display text-lg font-bold text-forest">{c.title}</h2>
              <p className="text-sm text-muted">{c.desc}</p>
            </Card>
          ))}
        </div>
        <Link to="/caretakers">
          <Button>Find a Caretaker</Button>
        </Link>
      </section>
    </PublicLayout>
  );
}

export function HowItWorksPage() {
  const steps = [
    { role: 'Patients & Guardians', items: ['Create an account and add patient care profile(s).', 'Specify care category, skills, date, time, and city.', 'Review smart match scores and exact criterion breakdowns.', 'Book an appointment or request Instant Care (₹99).', 'Complete service and leave a 5-category review.'] },
    { role: 'Caretakers', items: ['Register and complete experience, skills, rates, and bio.', 'Upload certificates and ID proof (PDF/JPG/PNG, max 5 MB).', 'AI extracts details as a recommendation; an administrator approves.', 'Set weekly schedule and leave dates.', 'Accept or reject care requests and complete appointments.'] },
  ];
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-brand">How It Works</p>
          <h1 className="mt-1 font-display text-4xl font-bold text-darkest">From care need to verified booking</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {steps.map((group) => (
            <Card key={group.role} className="p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-forest">{group.role}</h2>
              <ol className="space-y-3">
                {group.items.map((text, idx) => (
                  <li key={text} className="flex gap-3 text-sm text-charcoal">
                    <span className="h-6 w-6 shrink-0 rounded-pill bg-mint text-darkest text-xs font-bold flex items-center justify-center tabular-nums">
                      {idx + 1}
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ol>
            </Card>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}

const SERVICES = [
  { Icon: HeartHandshake, name: 'Elderly Care', desc: 'Daily companionship, mobility help, meal routines, and safety monitoring for seniors.' },
  { Icon: UserCheck, name: 'Disability Assistance', desc: 'Respectful, individualized support tailored to daily independence and accessibility.' },
  { Icon: Smile, name: 'Personal Care', desc: 'Hygiene, dressing, grooming, and dignified routine assistance at home.' },
  { Icon: HeartHandshake, name: 'Companion Care', desc: 'Conversation, errands, light outings, and emotional wellbeing support.' },
  { Icon: Activity, name: 'Mobility Assistance', desc: 'Transfers, walking aid support, and safe movement inside and outside the home.' },
  { Icon: Pill, name: 'Medication Assistance', desc: 'Timely reminders and routine tracking alongside prescribed care plans.' },
  { Icon: Stethoscope, name: 'Post-Hospital Support', desc: 'Non-clinical recovery support after discharge, coordinating rest and daily tasks.' },
  { Icon: Home, name: 'Daily Assistance', desc: 'Practical household organization, meal prep support, and day-to-day coordination.' },
];

export function ServicesPage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-brand">Services</p>
          <h1 className="mt-1 font-display text-4xl font-bold text-darkest">Care categories we support</h1>
          <p className="mt-2 text-sm text-muted max-w-2xl">
            Every category below maps directly to our patient care requirements form and smart matching engine.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SERVICES.map(({ Icon, name, desc }) => (
            <Card key={name} className="p-5 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="h-10 w-10 rounded-ctrl bg-mint text-forest flex items-center justify-center">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="font-display text-base font-bold text-darkest">{name}</h2>
                <p className="text-xs leading-relaxed text-muted">{desc}</p>
              </div>
              <Link
                to={`/caretakers?careType=${encodeURIComponent(name)}`}
                className="text-xs font-semibold text-forest hover:underline pt-2"
              >
                Find matching caretakers →
              </Link>
            </Card>
          ))}
        </div>
        <div className="rounded-card bg-forest p-5 text-white flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-sage shrink-0" aria-hidden="true" />
            <p className="text-sm">
              Need priority matching? Try <strong>Instant Care (₹99)</strong> — non-emergency requests only.
            </p>
          </div>
          <Link to="/patient">
            <Button variant="sage" size="sm">Open Patient Dashboard</Button>
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
