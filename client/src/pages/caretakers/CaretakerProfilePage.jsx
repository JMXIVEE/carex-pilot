import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, CalendarClock, Globe, MapPin, ShieldCheck, Star } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Alert, Badge, Card, Skeleton } from '../../components/ui/Feedback';
import { apiRequest } from '../../lib/api';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CaretakerProfilePage() {
  const { id } = useParams();
  const [caretaker, setCaretaker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest(`/caretakers/public/${id}`)
      .then((res) => setCaretaker(res.caretaker))
      .catch((err) => setError(err.message || 'Caretaker profile not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <Link to="/caretakers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Find Caretakers
        </Link>

        {loading ? (
          <Skeleton className="h-64 rounded-panel" />
        ) : error ? (
          <Alert variant="error" role="alert">{error}</Alert>
        ) : (
          <>
            <Card className="p-6 sm:p-8 rounded-panel grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-8 space-y-4">
                <div className="flex items-start gap-4">
                  {caretaker.photoUrl ? (
                    <img
                      src={caretaker.photoUrl}
                      alt={caretaker.fullName}
                      className="h-20 w-20 rounded-card object-cover border border-line shrink-0"
                    />
                  ) : (
                    <div className="h-20 w-20 rounded-card bg-mint text-forest font-display font-bold text-2xl flex items-center justify-center shrink-0">
                      {caretaker.fullName.charAt(0)}
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-darkest">
                      {caretaker.fullName}
                    </h1>
                    <p className="text-sm text-muted flex items-center gap-1.5 flex-wrap">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                      {caretaker.serviceAreaLabel} · {caretaker.experienceYears} years experience
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {caretaker.isVerified ? (
                        <Badge variant="mint">
                          <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Verified Caretaker
                        </Badge>
                      ) : (
                        <Badge variant="amber">Verification Pending</Badge>
                      )}
                      {caretaker.isDemo && <Badge variant="amber">Demo data</Badge>}
                      <Badge variant="neutral">
                        <Star className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                        {caretaker.reviewCount > 0
                          ? `${caretaker.avgRating.toFixed(1)} (${caretaker.reviewCount} reviews)`
                          : 'No reviews yet'}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-base font-bold text-darkest mb-1.5">About</h2>
                  <p className="text-sm leading-relaxed text-muted">
                    {caretaker.about || 'No bio added yet.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Skills</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {(caretaker.skills || []).map((s) => (
                        <Badge key={s} variant="neutral">{s}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Qualifications &amp; Certs</h3>
                    <ul className="space-y-1 text-sm text-charcoal">
                      {[...(caretaker.qualifications || []), ...(caretaker.certifications || [])].map((q) => (
                        <li key={q}>• {q}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {caretaker.languages?.length > 0 && (
                  <p className="text-sm text-muted flex items-center gap-2">
                    <Globe className="h-4 w-4 text-forest" aria-hidden="true" />
                    Languages: {caretaker.languages.join(', ')}
                  </p>
                )}
              </div>

              <div className="md:col-span-4 rounded-card bg-forest p-6 text-white space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-sage font-semibold">Service Rates</p>
                  <p className="mt-1 font-display text-3xl font-bold tabular-nums">
                    ₹{caretaker.hourlyRateInr}
                    <span className="text-sm font-normal text-mint/80"> / hour</span>
                  </p>
                  <p className="text-xs text-mint/80 mt-0.5 tabular-nums">
                    Daily rate: ₹{caretaker.dailyRateInr}
                  </p>
                </div>

                <Link to={`/book/${caretaker.id}`} className="block">
                  <Button variant="sage" className="w-full" data-testid="profile-book-btn">
                    Book Appointment
                  </Button>
                </Link>

                <div className="border-t border-white/15 pt-3 text-xs text-mint/80 space-y-1.5">
                  <p className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-sage shrink-0" aria-hidden="true" />
                    Private IDs &amp; certificates are never exposed publicly.
                  </p>
                </div>
              </div>
            </Card>

            {/* Weekly Availability */}
            <Card className="p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-darkest flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-forest" aria-hidden="true" />
                Weekly Schedule
              </h2>
              {caretaker.availability?.length === 0 ? (
                <p className="text-sm text-muted">No recurring schedule published yet.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {caretaker.availability.map((slot, idx) => (
                    <div key={`${slot.day_of_week}-${idx}`} className="rounded-ctrl border border-line bg-warm p-3 text-center">
                      <p className="text-xs font-bold text-forest">{DAYS[slot.day_of_week]}</p>
                      <p className="text-[11px] text-muted mt-0.5 tabular-nums">
                        {String(slot.start_time).slice(0, 5)}–{String(slot.end_time).slice(0, 5)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Reviews */}
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-darkest">Reviews</h2>
              {caretaker.reviews?.length === 0 ? (
                <p className="text-sm text-muted">No completed reviews yet.</p>
              ) : (
                <div className="space-y-3">
                  {caretaker.reviews.map((r) => (
                    <div key={r.id} className="rounded-ctrl border border-line bg-warm p-4 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-darkest">{r.reviewer_name}</span>
                        <span className="font-bold text-forest tabular-nums">
                          {Number(r.average_score).toFixed(1)} / 5
                        </span>
                      </div>
                      {r.comment && <p className="text-sm text-charcoal">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </PublicLayout>
  );
}
