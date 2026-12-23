import crypto from 'node:crypto';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { createNotification } from './auditService.js';
import { computeDistanceKm } from './mapsService.js';

export const ALLOWED_TRANSITIONS = Object.freeze({
  pending_payment: ['requested', 'confirmed', 'cancelled'],
  pending: ['accepted', 'rejected', 'cancelled'],
  requested: ['accepted', 'rejected', 'cancelled'],
  accepted: ['confirmed', 'in_progress', 'cancelled'],
  confirmed: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  rejected: [],
  cancelled: [],
});

const ACTIVE_HOLD_STATUSES = [
  'pending_payment',
  'pending',
  'requested',
  'accepted',
  'confirmed',
  'in_progress',
];

function normalizeTime(t) {
  const s = String(t || '').trim();
  return s.length === 5 ? `${s}:00` : s;
}

function toMinutes(t) {
  const [h, m] = String(t).split(':').map(Number);
  return h * 60 + (m || 0);
}

function formatAppointmentForUser(row, user) {
  const canSeeExactAddress =
    user.role === 'admin' ||
    row.patient_user_id === user.id ||
    (user.role === 'caretaker' &&
      ['accepted', 'confirmed', 'in_progress', 'completed'].includes(row.status));

  return {
    id: row.id,
    patientUserId: row.patient_user_id,
    patientId: row.patient_id,
    patientName: row.patient_name || null,
    caretakerId: row.caretaker_id,
    caretakerUserId: row.caretaker_user_id || null,
    caretakerName: row.caretaker_name || null,
    caretakerPhotoUrl: row.caretaker_photo ? `/api/media/photos/${row.caretaker_photo}` : null,
    serviceType: row.service_type,
    slotDate: String(row.slot_date).slice(0, 10),
    startTime: String(row.start_time).slice(0, 5),
    endTime: String(row.end_time).slice(0, 5),
    status: row.status,
    amountInr: Number(row.amount_inr || 0),
    paymentRequired: Boolean(row.payment_required),
    isInstantCare: Boolean(row.is_instant_care),
    careNotes: row.care_notes || '',
    // Exact address masked strictly until caretaker accepts!
    areaSnapshot: row.area_snapshot || '',
    citySnapshot: row.city_snapshot || '',
    addressSnapshot: canSeeExactAddress ? row.address_snapshot || '' : null,
    hasReview: Boolean(row.review_id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createAppointment(user, input) {
  const slotDate = input.slotDate;
  const startTime = normalizeTime(input.startTime);
  const endTime = normalizeTime(input.endTime);

  if (toMinutes(startTime) >= toMinutes(endTime)) {
    throw createHttpError(400, 'Appointment end time must be after start time.');
  }

  const durationHours = (toMinutes(endTime) - toMinutes(startTime)) / 60;
  const paymentRequired = Boolean(env.REQUIRE_PAYMENT_FOR_BOOKING);
  const initialStatus = paymentRequired ? 'pending_payment' : 'requested';
  const activeSlotKey = `${input.caretakerId}|${slotDate}|${startTime}|${endTime}`;

  const created = await db.transaction(async (trx) => {
    // Serialize concurrent booking attempts for this caretaker with row lock
    const caretaker = await trx('caretakers as c')
      .join('users as u', 'u.id', 'c.user_id')
      .select('c.*', 'u.id as caretaker_user_id', 'u.full_name as caretaker_name', 'u.is_active', 'u.is_blocked')
      .where('c.id', input.caretakerId)
      .forUpdate()
      .first();

    if (!caretaker || !caretaker.is_active || caretaker.is_blocked) {
      throw createHttpError(404, 'Caretaker not found or unavailable.');
    }

    // Overlap check inside locked transaction
    const existing = await trx('appointments')
      .select('id', 'start_time', 'end_time')
      .where({ caretaker_id: caretaker.id, slot_date: slotDate })
      .whereIn('status', ACTIVE_HOLD_STATUSES)
      .where('start_time', '<', endTime)
      .where('end_time', '>', startTime)
      .first();

    if (existing) {
      throw createHttpError(
        409,
        'This time slot conflicts with an existing booking. Please choose another time.'
      );
    }

    let patient = null;
    if (input.patientId) {
      patient = await trx('patients')
        .where({ id: input.patientId, user_id: user.id })
        .first();
      if (!patient) throw createHttpError(404, 'Selected patient profile not found.');
    } else {
      patient = await trx('patients')
        .where({ user_id: user.id })
        .orderBy('is_primary', 'desc')
        .first();
    }

    const amountInr = Math.max(
      100,
      Math.round(Number(caretaker.hourly_rate_inr || 350) * durationHours)
    );

    const id = crypto.randomUUID();
    await trx('appointments').insert({
      id,
      patient_user_id: user.id,
      patient_id: patient?.id || null,
      caretaker_id: caretaker.id,
      requirement_id: input.requirementId || null,
      service_type: input.serviceType,
      slot_date: slotDate,
      start_time: startTime,
      end_time: endTime,
      active_slot_key: activeSlotKey,
      status: initialStatus,
      amount_inr: amountInr,
      payment_required: paymentRequired,
      is_instant_care: Boolean(input.isInstantCare),
      care_notes: input.careNotes || null,
      address_snapshot: input.address || patient?.address || null,
      area_snapshot: input.area || patient?.area || null,
      city_snapshot: input.city || patient?.city || null,
    });

    const distance =
      patient?.lat && caretaker.lat
        ? await computeDistanceKm(
            { lat: patient.lat, lng: patient.lng },
            { lat: caretaker.lat, lng: caretaker.lng }
          )
        : null;

    return {
      id,
      caretakerUserId: caretaker.caretaker_user_id,
      caretakerName: caretaker.caretaker_name,
      distance,
      amountInr,
      status: initialStatus,
      paymentRequired,
    };
  });

  if (!created.paymentRequired) {
    await Promise.allSettled([
      createNotification({
        userId: created.caretakerUserId,
        type: 'booking_request',
        title: 'New Booking Request',
        body: `New ${input.serviceType} request for ${slotDate} (${startTime.slice(0, 5)}–${endTime.slice(0, 5)}).`,
        link: '/caretaker',
      }),
      createNotification({
        userId: user.id,
        type: 'booking_requested',
        title: 'Booking Request Sent',
        body: `Your request with ${created.caretakerName} for ${slotDate} is awaiting confirmation.`,
        link: '/patient',
      }),
    ]);
  }

  const appointment = await getAppointmentByIdForUser(created.id, user);
  return { appointment, distance: created.distance };
}

export async function listAppointmentsForUser(user) {
  let query = db('appointments as a')
    .join('caretakers as c', 'c.id', 'a.caretaker_id')
    .join('users as cu', 'cu.id', 'c.user_id')
    .join('users as pu', 'pu.id', 'a.patient_user_id')
    .leftJoin('reviews as r', 'r.appointment_id', 'a.id')
    .select(
      'a.*',
      'c.user_id as caretaker_user_id',
      'c.profile_photo_path as caretaker_photo',
      'cu.full_name as caretaker_name',
      'pu.full_name as patient_name',
      'r.id as review_id'
    )
    .orderBy('a.slot_date', 'desc')
    .orderBy('a.start_time', 'desc');

  if (user.role === 'patient') {
    query = query.where('a.patient_user_id', user.id);
  } else if (user.role === 'caretaker') {
    query = query.where('c.user_id', user.id);
  }

  const rows = await query.limit(150);
  return rows.map((r) => formatAppointmentForUser(r, user));
}

export async function getAppointmentByIdForUser(id, user) {
  const row = await db('appointments as a')
    .join('caretakers as c', 'c.id', 'a.caretaker_id')
    .join('users as cu', 'cu.id', 'c.user_id')
    .join('users as pu', 'pu.id', 'a.patient_user_id')
    .leftJoin('reviews as r', 'r.appointment_id', 'a.id')
    .select(
      'a.*',
      'cu.full_name as caretaker_name',
      'c.user_id as caretaker_user_id',
      'pu.full_name as patient_name',
      'r.id as review_id'
    )
    .where('a.id', id)
    .first();

  if (!row) throw createHttpError(404, 'Appointment not found.');

  if (
    user.role !== 'admin' &&
    row.patient_user_id !== user.id &&
    row.caretaker_user_id !== user.id
  ) {
    throw createHttpError(403, 'You do not have permission to view this appointment.');
  }

  return formatAppointmentForUser(row, user);
}

export async function transitionAppointmentStatus(id, user, nextStatus) {
  const row = await db('appointments as a')
    .join('caretakers as c', 'c.id', 'a.caretaker_id')
    .select('a.*', 'c.user_id as caretaker_user_id')
    .where('a.id', id)
    .first();

  if (!row) throw createHttpError(404, 'Appointment not found.');

  const isPatient = user.role === 'patient' && row.patient_user_id === user.id;
  const isCaretaker = user.role === 'caretaker' && row.caretaker_user_id === user.id;
  const isAdmin = user.role === 'admin';

  if (!isPatient && !isCaretaker && !isAdmin) {
    throw createHttpError(403, 'You do not have permission to update this appointment.');
  }

  // Enforce allowed state machine transitions
  const allowedNext = ALLOWED_TRANSITIONS[row.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw createHttpError(
      400,
      `Cannot move appointment from "${row.status}" to "${nextStatus}".`
    );
  }

  // Role-level action permissions
  if (['accepted', 'rejected', 'in_progress', 'completed'].includes(nextStatus) && !isCaretaker && !isAdmin) {
    throw createHttpError(403, 'Only the assigned caretaker can perform this action.');
  }
  if (nextStatus === 'cancelled' && !isPatient && !isCaretaker && !isAdmin) {
    throw createHttpError(403, 'You cannot cancel this appointment.');
  }

  // Clear active_slot_key when freeing a slot on reject/cancel
  const clearSlot = nextStatus === 'rejected' || nextStatus === 'cancelled';

  await db('appointments')
    .where({ id })
    .update({
      status: nextStatus,
      ...(clearSlot ? { active_slot_key: null } : {}),
      updated_at: db.fn.now(),
    });

  const targetUserId = isCaretaker ? row.patient_user_id : row.caretaker_user_id;
  const notifTitle = {
    accepted: 'Booking Accepted',
    rejected: 'Booking Rejected',
    confirmed: 'Booking Confirmed',
    in_progress: 'Care Service Started',
    completed: 'Care Service Completed',
    cancelled: 'Appointment Cancelled',
  }[nextStatus];

  if (notifTitle) {
    await createNotification({
      userId: targetUserId,
      type: `booking_${nextStatus}`,
      title: notifTitle,
      body: `${row.service_type} on ${String(row.slot_date).slice(0, 10)} is now ${nextStatus.replaceAll('_', ' ')}.`,
      link: targetUserId === row.patient_user_id ? '/patient' : '/caretaker',
    }).catch(() => {});
  }

  return getAppointmentByIdForUser(id, user);
}
