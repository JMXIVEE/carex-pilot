import { Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { BrandMark } from '../../components/shared/BrandMark';
import { Card } from '../../components/ui/Feedback';

export function PrivacyPage() {
  return (
    <main className="min-h-screen bg-warm py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <BrandMark showTagline />
          <Link
            to="/login"
            data-testid="privacy-back-link"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:text-midgreen"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to login
          </Link>
        </div>

        <Card className="p-6 sm:p-8 rounded-panel space-y-5">
          <div className="flex items-center gap-2.5 text-forest">
            <Shield className="h-6 w-6" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold text-darkest">
              Privacy &amp; Security Notice
            </h1>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-charcoal">
            <h2 className="font-display text-base font-semibold text-darkest">
              Sign-in activity and owner notifications
            </h2>
            <p>
              For security, CAREX PILOT records sign-in activity and notifies the platform owner.
              Notifications include account role, email address, coarse network prefix, device label,
              timestamp, and success or failure status. Failed-login bursts, lockouts, new registrations,
              and administrator sign-ins trigger immediate alerts; successful patient and caretaker
              sign-ins are batched into a 15-minute digest.
            </p>
            <p className="font-medium text-forest">
              Passwords are stored only as Argon2id cryptographic hashes. CAREX PILOT never emails,
              logs, displays, or stores plaintext passwords, password hashes, reset links, or session
              tokens in owner notifications.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-charcoal">
            <h2 className="font-display text-base font-semibold text-darkest">
              Location and document privacy
            </h2>
            <p>
              Public caretaker discovery shows only approximate areas and distances. Exact addresses
              are visible only to the patient/guardian and to a caretaker with an accepted booking.
              Caretaker verification documents are stored outside public web directories and served
              solely through authorized endpoints.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-charcoal">
            <h2 className="font-display text-base font-semibold text-darkest">
              Retention period
            </h2>
            <p>
              Authentication events are automatically deleted after the configured retention period
              (default 90 days).
            </p>
          </section>
        </Card>
      </div>
    </main>
  );
}
