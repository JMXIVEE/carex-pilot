import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, CalendarCheck2 } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Alert, Badge, Card } from '../../components/ui/Feedback';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';

const CARE_TYPES = [
  'Elderly Care',
  'Disability Assistance',
  'Personal Care',
  'Companion Care',
  'Mobility Assistance',
  'Medication Assistance',
  'Post-Hospital Support',
  'Daily Assistance',
];

export function BookingPage() {
  const { caretakerId } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [caretaker, setCaretaker] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [form, setForm] = useState({
    patientId: '',
    serviceType: 'Elderly Care',
    slotDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    startTime: '09:00',
    endTime: '11:00',
    area: '',
    city: '',
    address: '',
    careNotes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest(`/caretakers/public/${caretakerId}`)
      .then((res) => {
        setCaretaker(res.caretaker);
        setForm((p) => ({ ...p, city: res.caretaker.city || '' }));
      })
      .catch(() => setError('Caretaker not found.'));

    if (user?.role === 'patient') {
      apiRequest('/patient/profiles')
        .then((res) => {
          setProfiles(res.profiles || []);
          if (res.profiles?.[0]) {
            const p0 = res.profiles[0];
            setForm((f) => ({
              ...f,
              patientId: p0.id,
              area: p0.area || '',
              city: p0.city || f.city,
              address: p0.address || '',
            }));
          }
        })
        .catch(() => {});
    }
  }, [caretakerId, user]);

  function estimatedTotal() {
    if (!caretaker) return 0;
    const [sh, sm] = form.startTime.split(':').map(Number);
    const [eh, em] = form.endTime.split(':').map(Number);
    const hrs = Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
    return Math.round(hrs * caretaker.hourlyRateInr);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'patient') {
      setError('Log in as a Patient / Guardian to book appointments.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest('/appointments', {
        method: 'POST',
        body: {
          caretakerId,
          patientId: form.patientId || null,
          serviceType: form.serviceType,
          slotDate: form.slotDate,
          startTime: form.startTime,
          endTime: form.endTime,
          careNotes: form.careNotes,
          address: form.address,
          area: form.area,
          city: form.city,
        },
      });

      if (res.appointment.paymentRequired) {
        const order = await apiRequest('/payments/order', {
          method: 'POST',
          body: { purpose: 'booking', appointmentId: res.appointment.id },
        });
        navigate(`/payments/checkout/${order.payment.id}`);
        return;
      }

      showToast('Booking request sent to caretaker.', 'success');
      navigate('/patient?tab=appointments');
    } catch (err) {
      setError(err.message || 'Could not create appointment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <Link to={`/caretakers/${caretakerId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to profile
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6 rounded-panel space-y-4">
            <h1 className="font-display text-2xl font-bold text-darkest flex items-center gap-2">
              <CalendarCheck2 className="h-6 w-6 text-forest" aria-hidden="true" />
              Book Appointment
            </h1>

            {error && <Alert variant="error" role="alert">{error}</Alert>}

            <form onSubmit={handleSubmit} className="space-y-4">
              {profiles.length > 0 && (
                <Select
                  label="Patient profile"
                  value={form.patientId}
                  onChange={(e) => setForm((p) => ({ ...p, patientId: e.target.value }))}
                >
                  {profiles.map((pr) => (
                    <option key={pr.id} value={pr.id}>{pr.full_name} ({pr.city})</option>
                  ))}
                </Select>
              )}

              <Select
                label="Service type"
                value={form.serviceType}
                onChange={(e) => setForm((p) => ({ ...p, serviceType: e.target.value }))}
              >
                {CARE_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Date"
                  type="date"
                  required
                  value={form.slotDate}
                  onChange={(e) => setForm((p) => ({ ...p, slotDate: e.target.value }))}
                />
                <Input
                  label="Start time"
                  type="time"
                  required
                  value={form.startTime}
                  onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))}
                />
                <Input
                  label="End time"
                  type="time"
                  required
                  value={form.endTime}
                  onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Area / Neighbourhood"
                  value={form.area}
                  onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
                />
                <Input
                  label="City"
                  required
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                />
              </div>

              <Input
                label="Exact address (hidden until accepted)"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              />

              <Textarea
                label="Care instructions / notes"
                rows={3}
                value={form.careNotes}
                onChange={(e) => setForm((p) => ({ ...p, careNotes: e.target.value }))}
              />

              <Button type="submit" loading={submitting} data-testid="booking-submit" className="w-full">
                {submitting ? 'Confirming slot...' : 'Confirm Booking Request'}
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-5 p-6 rounded-panel bg-forest text-white border-forest space-y-4 h-fit">
            <p className="text-xs font-semibold uppercase tracking-widest text-sage">Summary</p>
            {caretaker && (
              <>
                <div className="space-y-1">
                  <p className="font-display text-xl font-bold">{caretaker.fullName}</p>
                  <p className="text-xs text-mint/80">{caretaker.serviceAreaLabel}</p>
                  {caretaker.isVerified && (
                    <Badge variant="sage" className="mt-1">
                      <BadgeCheck className="h-3 w-3" /> Verified
                    </Badge>
                  )}
                </div>
                <div className="border-t border-white/15 pt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-mint/80">Rate</span>
                    <span className="tabular-nums">₹{caretaker.hourlyRateInr}/hr</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-mint/80">Slot</span>
                    <span className="tabular-nums">{form.startTime}–{form.endTime}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-white/15 font-display text-lg font-bold">
                    <span>Estimated total</span>
                    <span className="tabular-nums">₹{estimatedTotal()}</span>
                  </div>
                </div>
                <p className="text-xs text-mint/75">
                  Double-booking is prevented by a database lock. Normal bookings confirm when the caretaker accepts (unless payment-at-booking is turned on).
                </p>
              </>
            )}
          </Card>
        </div>
      </div>
    </PublicLayout>
  );
}
