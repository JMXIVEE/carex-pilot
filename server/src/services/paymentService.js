import crypto from 'node:crypto';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { generateReceiptRef, safeEqualStrings } from '../utils/crypto.js';
import { createNotification } from './auditService.js';
import { PLAN_LIMITS } from '../middleware/subscriptionGuard.js';

function getRazorpayAuthHeader() {
  return 'Basic ' + Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
}

function isRazorpayLive() {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}

export async function createPaymentOrder({ user, purpose, plan, appointmentId, instantCareRequestId }) {
  let amountInr = 0;
  let subscriptionId = null;
  let resolvedAppointmentId = null;
  let resolvedInstantId = null;
  const metadata = {};

  if (purpose === 'subscription') {
    if (plan !== 'premium' && plan !== 'family') {
      throw createHttpError(400, 'Select Premium (₹199/mo) or Family Care (₹499/mo).');
    }
    amountInr = PLAN_LIMITS[plan].priceInr;
    subscriptionId = crypto.randomUUID();
    await db('subscriptions').insert({
      id: subscriptionId,
      user_id: user.id,
      plan,
      status: 'pending_payment',
      price_inr: amountInr,
      auto_renew: false,
    });
    metadata.plan = plan;
  } else if (purpose === 'instant_care') {
    if (!instantCareRequestId) {
      throw createHttpError(400, 'Instant Care request ID is required.');
    }
    const ic = await db('instant_care_requests')
      .where({ id: instantCareRequestId, patient_user_id: user.id })
      .first();
    if (!ic) throw createHttpError(404, 'Instant Care request not found.');
    if (ic.status !== 'pending_payment') {
      throw createHttpError(400, 'This Instant Care request does not require payment.');
    }
    amountInr = Number(ic.fee_inr || env.INSTANT_CARE_FEE_INR);
    resolvedInstantId = ic.id;
  } else if (purpose === 'booking') {
    if (!appointmentId) {
      throw createHttpError(400, 'Appointment ID is required.');
    }
    const appt = await db('appointments')
      .where({ id: appointmentId, patient_user_id: user.id })
      .first();
    if (!appt) throw createHttpError(404, 'Appointment not found.');
    if (appt.status !== 'pending_payment') {
      throw createHttpError(400, 'This appointment is not awaiting payment.');
    }
    amountInr = Number(appt.amount_inr);
    resolvedAppointmentId = appt.id;
  } else {
    throw createHttpError(400, 'Unsupported payment purpose.');
  }

  const receiptRef = generateReceiptRef();
  const live = isRazorpayLive();
  let gatewayOrderId = `mock_order_${crypto.randomUUID().replaceAll('-', '').slice(0, 18)}`;

  if (live) {
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: getRazorpayAuthHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInr * 100, // paise
        currency: 'INR',
        receipt: receiptRef,
        notes: { purpose, userId: user.id },
      }),
    });
    if (!res.ok) {
      throw createHttpError(502, 'Could not initialize Razorpay order. Please retry.');
    }
    const order = await res.json();
    gatewayOrderId = order.id;
  }

  const paymentId = crypto.randomUUID();
  await db('payments').insert({
    id: paymentId,
    user_id: user.id,
    appointment_id: resolvedAppointmentId,
    subscription_id: subscriptionId,
    instant_care_request_id: resolvedInstantId,
    purpose,
    amount_inr: amountInr,
    currency: 'INR',
    gateway: live ? 'razorpay' : 'mock',
    gateway_order_id: gatewayOrderId,
    status: 'initiated',
    receipt_ref: receiptRef,
    metadata_json: JSON.stringify(metadata),
    is_mock: !live,
  });

  const payment = await db('payments').where({ id: paymentId }).first();
  return {
    payment,
    checkout: {
      gateway: live ? 'razorpay' : 'mock',
      keyId: live ? env.RAZORPAY_KEY_ID : null,
      orderId: gatewayOrderId,
      amountPaise: amountInr * 100,
      amountInr,
      currency: 'INR',
      receiptRef,
      isMock: !live,
    },
  };
}

export async function verifyAndFinalizePayment({
  user,
  paymentId,
  orderId,
  gatewayPaymentId,
  signature,
  simulateOutcome,
  paymentMethod = 'card',
}) {
  const payment = await db('payments')
    .where({ id: paymentId, user_id: user.id })
    .first();
  if (!payment) throw createHttpError(404, 'Payment record not found.');

  // Idempotent guard: already finalized successfully
  if (payment.status === 'successful') {
    return { payment, idempotent: true };
  }

  if (orderId && payment.gateway_order_id !== orderId) {
    throw createHttpError(400, 'Order ID does not match payment record.');
  }

  if (payment.gateway === 'razorpay') {
    if (!gatewayPaymentId || !signature) {
      throw createHttpError(400, 'Missing Razorpay payment signature.');
    }
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${payment.gateway_order_id}|${gatewayPaymentId}`)
      .digest('hex');
    if (!safeEqualStrings(expected, signature)) {
      await db('payments')
        .where({ id: payment.id })
        .update({ status: 'failed', failure_reason: 'Invalid payment signature' });
      throw createHttpError(400, 'Payment signature verification failed.');
    }
  } else {
    // Explicit [MOCK] gateway flow — lets users/tests exercise the failure + retry loop!
    if (simulateOutcome === 'fail' || simulateOutcome === 'cancel') {
      const failStatus = simulateOutcome === 'cancel' ? 'cancelled' : 'failed';
      await db('payments').where({ id: payment.id }).update({
        status: failStatus,
        failure_reason:
          simulateOutcome === 'cancel'
            ? '[MOCK] User cancelled payment'
            : '[MOCK] Simulated gateway decline — please retry',
        updated_at: db.fn.now(),
      });
      await createNotification({
        userId: user.id,
        type: 'payment_failed',
        title: 'Payment Not Completed',
        body: `Your ${payment.purpose.replaceAll('_', ' ')} payment (${payment.receipt_ref}) did not succeed. You can safely retry.`,
        link: `/payments/checkout/${payment.id}`,
      }).catch(() => {});
      const updated = await db('payments').where({ id: payment.id }).first();
      return { payment: updated, failed: true };
    }
  }

  const finalGatewayPayId =
    payment.gateway === 'razorpay'
      ? gatewayPaymentId
      : `mock_pay_${crypto.randomUUID().replaceAll('-', '').slice(0, 16)}`;

  await db.transaction(async (trx) => {
    await trx('payments').where({ id: payment.id }).update({
      gateway_payment_id: finalGatewayPayId,
      status: 'successful',
      payment_method: payment.is_mock ? `[MOCK] ${paymentMethod}` : paymentMethod,
      failure_reason: null,
      updated_at: trx.fn.now(),
    });

    if (payment.purpose === 'subscription' && payment.subscription_id) {
      const subRow = await trx('subscriptions').where({ id: payment.subscription_id }).first();
      if (subRow) {
        // Deactivate older active subscriptions for this user
        await trx('subscriptions')
          .where({ user_id: user.id, status: 'active' })
          .update({ status: 'expired' });

        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await trx('subscriptions').where({ id: subRow.id }).update({
          status: 'active',
          starts_at: trx.fn.now(),
          expires_at: expiresAt,
          updated_at: trx.fn.now(),
        });
      }
    } else if (payment.purpose === 'instant_care' && payment.instant_care_request_id) {
      const expiresAt = new Date(Date.now() + env.INSTANT_CARE_EXPIRY_MINUTES * 60 * 1000);
      await trx('instant_care_requests')
        .where({ id: payment.instant_care_request_id })
        .update({ status: 'searching', expires_at: expiresAt, updated_at: trx.fn.now() });
    } else if (payment.purpose === 'booking' && payment.appointment_id) {
      await trx('appointments')
        .where({ id: payment.appointment_id })
        .update({ status: 'confirmed', updated_at: trx.fn.now() });
    }
  });

  await createNotification({
    userId: user.id,
    type: payment.purpose === 'subscription' ? 'subscription_activated' : 'payment_successful',
    title: 'Payment Successful',
    body: `Payment of ₹${payment.amount_inr} received (${payment.receipt_ref}).${payment.is_mock ? ' [MOCK]' : ''}`,
    link: `/payments/checkout/${payment.id}`,
  }).catch(() => {});

  const updated = await db('payments').where({ id: payment.id }).first();
  return { payment: updated, idempotent: false };
}

export async function processPaymentWebhook({ rawBody, signature, eventIdHeader }) {
  const secret = env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    throw createHttpError(503, 'Webhook secret is not configured.');
  }
  if (!rawBody || !signature) {
    throw createHttpError(400, 'Missing webhook body or signature.');
  }

  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  if (!safeEqualStrings(expected, signature)) {
    throw createHttpError(400, 'Invalid webhook signature.');
  }

  const payload = JSON.parse(rawBody.toString('utf8'));
  const eventId =
    eventIdHeader ||
    crypto.createHash('sha256').update(rawBody).digest('hex');

  const existing = await db('payment_webhook_events').where({ event_id: eventId }).first();
  if (existing) {
    return { received: true, idempotent: true };
  }

  await db('payment_webhook_events').insert({
    id: crypto.randomUUID(),
    event_id: eventId,
    event_type: payload.event || 'unknown',
    gateway: 'razorpay',
    payload_sha256: crypto.createHash('sha256').update(rawBody).digest('hex'),
  });

  const payEntity = payload?.payload?.payment?.entity;
  if (payEntity?.order_id) {
    const payment = await db('payments').where({ gateway_order_id: payEntity.order_id }).first();
    if (payment && payment.status !== 'successful' && payload.event === 'payment.captured') {
      await db('payments').where({ id: payment.id }).update({
        status: 'successful',
        gateway_payment_id: payEntity.id || payment.gateway_payment_id,
        payment_method: payEntity.method || 'razorpay',
        updated_at: db.fn.now(),
      });
    } else if (payment && payload.event === 'payment.failed') {
      await db('payments').where({ id: payment.id }).update({
        status: 'failed',
        failure_reason: payEntity.error_description || 'Payment failed',
        updated_at: db.fn.now(),
      });
    }
  }

  return { received: true, idempotent: false };
}
