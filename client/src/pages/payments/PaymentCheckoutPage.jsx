import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Copy, CreditCard, RefreshCw, ShieldAlert } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Alert, Badge, Card, Skeleton } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { apiRequest } from '../../lib/api';

/**
 * Checkout & Confirmation Flow following Payment.pdf page 2:
 * Step progress bar -> itemized summary -> payment/retry loop -> copyable reference receipt.
 */
export function PaymentCheckoutPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [payment, setPayment] = useState(null);
  const [razorpayKeyId, setRazorpayKeyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  async function loadPayment() {
    setLoading(true);
    try {
      const res = await apiRequest(`/payments/${id}`);
      setPayment(res.payment);
      setRazorpayKeyId(res.razorpayKeyId || null);
    } catch (err) {
      setError(err.message || 'Payment record not found.');
    } finally {
      setLoading(false);
    }
  }

  function loadRazorpayScript() {
    return new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(true));
        existing.addEventListener('error', () => resolve(false));
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  async function openRazorpayCheckout() {
    if (!payment || !razorpayKeyId) {
      setError('Razorpay key is not configured on the server.');
      return;
    }
    setError('');
    setProcessing(true);
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      setProcessing(false);
      setError('Could not load Razorpay Checkout. Check your internet connection and retry.');
      return;
    }

    const rzp = new window.Razorpay({
      key: razorpayKeyId,
      amount: Number(payment.amount_inr) * 100,
      currency: payment.currency || 'INR',
      name: 'CAREX PILOT',
      description: payment.purpose.replaceAll('_', ' '),
      order_id: payment.gateway_order_id,
      theme: { color: '#163832' },
      handler: async (response) => {
        try {
          const res = await apiRequest('/payments/verify', {
            method: 'POST',
            body: {
              paymentId: payment.id,
              orderId: response.razorpay_order_id,
              gatewayPaymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              paymentMethod: 'razorpay',
            },
          });
          setPayment(res.payment);
          showToast('Payment verified and confirmed.', 'success');
        } catch (err) {
          setError(err.message || 'Server signature verification failed.');
        } finally {
          setProcessing(false);
        }
      },
      modal: {
        ondismiss: () => {
          setProcessing(false);
          setError('Payment window was closed before completion. Click below to retry.');
        },
      },
    });
    rzp.on('payment.failed', (resp) => {
      setProcessing(false);
      setError(resp?.error?.description || 'Payment failed at gateway. Please retry.');
    });
    rzp.open();
  }

  useEffect(() => {
    loadPayment();
  }, [id]);

  async function runVerification(simulateOutcome) {
    setProcessing(true);
    setError('');
    try {
      const res = await apiRequest('/payments/verify', {
        method: 'POST',
        body: {
          paymentId: payment.id,
          orderId: payment.gateway_order_id,
          simulateOutcome,
          paymentMethod: 'upi',
        },
      });
      setPayment(res.payment);
      if (res.failed) {
        setError(res.payment.failure_reason || 'Payment failed. Please retry.');
      } else {
        showToast('Payment confirmed successfully.', 'success');
      }
    } catch (err) {
      setError(err.message || 'Payment verification failed.');
    } finally {
      setProcessing(false);
    }
  }

  function copyReceipt() {
    if (!payment?.receipt_ref) return;
    navigator.clipboard?.writeText(payment.receipt_ref);
    showToast('Receipt reference copied.', 'success');
  }

  const isSuccess = payment?.status === 'successful';
  const isFailed = payment?.status === 'failed' || payment?.status === 'cancelled';

  return (
    <PublicLayout>
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        {loading ? (
          <Skeleton className="h-96 rounded-panel" />
        ) : !payment ? (
          <Alert variant="error" role="alert">{error || 'Payment not found.'}</Alert>
        ) : (
          <Card className="p-6 sm:p-8 rounded-panel space-y-6">
            {/* Step Progress Indicator (Payment.pdf p2) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-muted">
                <span>{isSuccess ? 'Finish' : 'Payment method'}</span>
                <span className="capitalize">{payment.purpose.replaceAll('_', ' ')}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="h-1.5 rounded-pill bg-forest" />
                <div className="h-1.5 rounded-pill bg-forest" />
                <div className={`h-1.5 rounded-pill ${isSuccess ? 'bg-forest' : 'bg-line'}`} />
              </div>
            </div>

            {payment.is_mock && (
              <Alert variant="warning" title="MOCK Payment Gateway Active">
                Razorpay credentials are not configured. No real money is charged. Use the buttons below to verify both success and failure/retry behavior.
              </Alert>
            )}

            {error && <Alert variant="error" role="alert">{error}</Alert>}

            {isSuccess ? (
              <div className="text-center space-y-5 py-2">
                <div className="mx-auto h-16 w-16 rounded-pill bg-mint text-forest flex items-center justify-center">
                  <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="font-display text-2xl font-bold text-darkest">
                    Payment Confirmed
                  </h1>
                  <p className="mt-1 text-sm text-muted">
                    Amount verified on the server: <strong className="tabular-nums text-darkest">₹{payment.amount_inr}</strong>
                    {payment.is_mock ? ' [MOCK]' : ''}
                  </p>
                </div>

                <div className="rounded-ctrl border border-line bg-warm p-4 flex items-center justify-between gap-2 text-left">
                  <div>
                    <p className="text-[11px] uppercase font-semibold text-muted">Receipt Reference</p>
                    <p className="font-mono text-sm font-bold text-darkest">{payment.receipt_ref}</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={copyReceipt} data-testid="copy-receipt-btn">
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <Link to="/patient?tab=payments">
                    <Button className="w-full">View Receipts</Button>
                  </Link>
                  <Link to="/patient">
                    <Button variant="secondary" className="w-full">Back to Dashboard</Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="rounded-card bg-warm border border-line p-5 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted">Order ID</span>
                    <span className="font-mono text-xs text-darkest truncate max-w-[200px]">
                      {payment.gateway_order_id}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Status</span>
                    <Badge variant={isFailed ? 'red' : 'amber'}>{payment.status}</Badge>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-line font-display text-lg font-bold text-darkest">
                    <span>Total due</span>
                    <span className="tabular-nums">₹{payment.amount_inr}</span>
                  </div>
                </div>

                {payment.is_mock ? (
                  <div className="space-y-2.5">
                    <Button
                      size="lg"
                      loading={processing}
                      data-testid="mock-pay-succeed"
                      onClick={() => runVerification('succeed')}
                      className="w-full"
                    >
                      <CreditCard className="h-4 w-4" aria-hidden="true" />
                      {isFailed ? 'Retry & Complete Payment [MOCK]' : 'Complete Payment [MOCK]'}
                    </Button>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={processing}
                        data-testid="mock-pay-fail"
                        onClick={() => runVerification('fail')}
                      >
                        <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                        Simulate Failure
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={processing}
                        data-testid="mock-pay-cancel"
                        onClick={() => runVerification('cancel')}
                      >
                        <RefreshCw className="h-4 w-4" aria-hidden="true" />
                        Simulate Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Button
                      size="lg"
                      loading={processing}
                      data-testid="razorpay-pay-btn"
                      onClick={openRazorpayCheckout}
                      className="w-full"
                    >
                      <CreditCard className="h-4 w-4" aria-hidden="true" />
                      {isFailed ? `Retry ₹${payment.amount_inr} with Razorpay` : `Pay ₹${payment.amount_inr} with Razorpay`}
                    </Button>
                    <p className="text-xs text-center text-muted">
                      Your payment signature is verified on our server before confirmation.
                    </p>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}
      </div>
    </PublicLayout>
  );
}
