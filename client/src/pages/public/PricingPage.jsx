import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Zap } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Alert, Badge, Card } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../lib/api';

export function PricingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [busyPlan, setBusyPlan] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/payments/plans')
      .then((res) => setPlans(res.plans || []))
      .catch(() => setError('Could not load subscription plans.'));
  }, []);

  async function selectPlan(planId) {
    setError('');
    if (!user) {
      navigate('/login');
      return;
    }
    if (planId === 'free') {
      navigate('/patient');
      return;
    }
    if (user.role !== 'patient') {
      setError('Subscriptions are available for Patient / Guardian accounts.');
      return;
    }
    setBusyPlan(planId);
    try {
      const res = await apiRequest('/payments/order', {
        method: 'POST',
        body: { purpose: 'subscription', plan: planId },
      });
      navigate(`/payments/checkout/${res.payment.id}`);
    } catch (err) {
      setError(err.message || 'Could not start checkout.');
    } finally {
      setBusyPlan('');
    }
  }

  return (
    <PublicLayout>
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-brand">Pricing</p>
          <h1 className="font-display text-4xl font-bold text-darkest">
            Plans for individuals and families
          </h1>
          <p className="text-sm text-muted">
            Subscription entitlements are enforced directly on the backend. Payments run through Razorpay when configured, or a clearly labelled MOCK gateway locally.
          </p>
        </div>

        {error && <Alert variant="error" role="alert">{error}</Alert>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const featured = plan.id === 'premium';
            return (
              <Card
                key={plan.id}
                className={
                  featured
                    ? 'p-7 rounded-panel bg-forest text-white border-forest flex flex-col justify-between space-y-6'
                    : 'p-7 rounded-panel flex flex-col justify-between space-y-6'
                }
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold">{plan.name}</h2>
                    {featured && <Badge variant="sage">Popular</Badge>}
                  </div>
                  <p className="font-display text-4xl font-bold tabular-nums">
                    ₹{plan.priceInr}
                    <span className={`text-sm font-normal ${featured ? 'text-mint/80' : 'text-muted'}`}>
                      {plan.priceInr > 0 ? ' / month' : ' forever'}
                    </span>
                  </p>
                  <ul className="space-y-2.5 text-sm">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className={`h-4 w-4 shrink-0 mt-0.5 ${featured ? 'text-sage' : 'text-forest'}`} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  variant={featured ? 'sage' : 'primary'}
                  loading={busyPlan === plan.id}
                  data-testid={`pricing-select-${plan.id}`}
                  onClick={() => selectPlan(plan.id)}
                  className="w-full"
                >
                  {plan.id === 'free' ? 'Use Free Plan' : `Choose ${plan.name}`}
                </Button>
              </Card>
            );
          })}
        </div>

        <Card className="p-6 flex flex-wrap items-center justify-between gap-4 border-sage bg-mint/35">
          <div className="flex items-start gap-3 max-w-2xl">
            <Zap className="h-5 w-5 text-forest shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display font-bold text-darkest">Instant Care — ₹99 per request</h3>
              <p className="text-xs text-muted mt-0.5">
                Priority caretaker matching with a 15-minute response window. Availability is not guaranteed and Instant Care is not an emergency medical service.
              </p>
            </div>
          </div>
          <Button variant="primary" size="sm" onClick={() => navigate(user ? '/patient' : '/login')}>
            Request Instant Care
          </Button>
        </Card>
      </section>
    </PublicLayout>
  );
}
