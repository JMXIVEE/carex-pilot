import crypto from 'node:crypto';
import { db } from '../config/db.js';
import { createHttpError } from '../middleware/errorHandler.js';
import { getActiveSubscriptionForUser } from '../middleware/subscriptionGuard.js';

function parseJsonArray(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function normalizeTime(t) {
  if (!t) return null;
  return t.length === 5 ? `${t}:00` : t;
}

export async function listPatientProfiles(userId) {
  return db('patients')
    .where({ user_id: userId })
    .orderBy('is_primary', 'desc')
    .orderBy('created_at', 'asc');
}

export async function createPatientProfile(userId, input) {
  const sub = await getActiveSubscriptionForUser(userId);
  const [{ cnt }] = await db('patients').where({ user_id: userId }).count({ cnt: '*' });
  const count = Number(cnt || 0);

  if (count >= sub.limits.maxPatientProfiles) {
    throw createHttpError(
      403,
      `Your ${sub.plan} plan supports up to ${sub.limits.maxPatientProfiles} patient profile(s). Upgrade to Family Care for multiple profiles.`,
      'PLAN_LIMIT_REACHED'
    );
  }

  const id = crypto.randomUUID();
  await db('patients').insert({
    id,
    user_id: userId,
    is_primary: count === 0,
    full_name: input.fullName,
    age: input.age ?? null,
    date_of_birth: input.dateOfBirth || null,
    gender: input.gender || null,
    address: input.address || null,
    area: input.area || null,
    city: input.city,
    lat: input.lat ?? null,
    lng: input.lng ?? null,
    mobility_requirements: input.mobilityRequirements || null,
    care_assistance_requirements: input.careAssistanceRequirements || null,
    medication_assistance: Boolean(input.medicationAssistance),
    personal_care_requirements: Boolean(input.personalCareRequirements),
    preferred_caretaker: input.preferredCaretaker || null,
    preferred_timing: input.preferredTiming || null,
    emergency_contact: input.emergencyContact || null,
    additional_notes: input.additionalNotes || null,
  });

  if (count === 0 && input.emergencyContact !== undefined) {
    const g = await db('guardians').where({ user_id: userId }).first();
    if (g) {
      await db('guardians')
        .where({ id: g.id })
        .update({
          emergency_phone: input.emergencyContact || null,
          city: input.city || g.city,
          updated_at: db.fn.now(),
        });
    } else {
      await db('guardians').insert({
        id: crypto.randomUUID(),
        user_id: userId,
        city: input.city || null,
        emergency_phone: input.emergencyContact || null,
      });
    }
  }

  return db('patients').where({ id, user_id: userId }).first();
}

export async function updatePatientProfile(userId, profileId, input) {
  const existing = await db('patients').where({ id: profileId, user_id: userId }).first();
  if (!existing) {
    throw createHttpError(404, 'Patient profile not found.');
  }

  await db.transaction(async (trx) => {
    await trx('patients')
      .where({ id: profileId, user_id: userId })
      .update({
        full_name: input.fullName,
        age: input.age !== undefined ? input.age : existing.age,
        date_of_birth: input.dateOfBirth !== undefined ? input.dateOfBirth || null : existing.date_of_birth,
        gender: input.gender !== undefined ? input.gender || null : existing.gender,
        address: input.address !== undefined ? input.address || null : existing.address,
        area: input.area !== undefined ? input.area || null : existing.area,
        city: input.city || existing.city,
        lat: input.lat ?? existing.lat,
        lng: input.lng ?? existing.lng,
        mobility_requirements:
          input.mobilityRequirements !== undefined
            ? input.mobilityRequirements || null
            : existing.mobility_requirements,
        care_assistance_requirements:
          input.careAssistanceRequirements !== undefined
            ? input.careAssistanceRequirements || null
            : existing.care_assistance_requirements,
        medication_assistance:
          input.medicationAssistance !== undefined
            ? Boolean(input.medicationAssistance)
            : existing.medication_assistance,
        personal_care_requirements:
          input.personalCareRequirements !== undefined
            ? Boolean(input.personalCareRequirements)
            : existing.personal_care_requirements,
        preferred_caretaker:
          input.preferredCaretaker !== undefined
            ? input.preferredCaretaker || null
            : existing.preferred_caretaker,
        preferred_timing:
          input.preferredTiming !== undefined
            ? input.preferredTiming || null
            : existing.preferred_timing,
        emergency_contact:
          input.emergencyContact !== undefined
            ? input.emergencyContact || null
            : existing.emergency_contact,
        additional_notes:
          input.additionalNotes !== undefined
            ? input.additionalNotes || null
            : existing.additional_notes,
        updated_at: trx.fn.now(),
      });

    if (existing.is_primary) {
      const userPatch = { updated_at: trx.fn.now() };
      if (input.fullName) userPatch.full_name = input.fullName;
      if (input.phone !== undefined) userPatch.phone = input.phone || null;
      await trx('users').where({ id: userId }).update(userPatch);

      if (input.emergencyContact !== undefined) {
        const g = await trx('guardians').where({ user_id: userId }).first();
        if (g) {
          await trx('guardians')
            .where({ id: g.id })
            .update({
              emergency_phone: input.emergencyContact || null,
              city: input.city || g.city,
              updated_at: trx.fn.now(),
            });
        } else {
          await trx('guardians').insert({
            id: crypto.randomUUID(),
            user_id: userId,
            city: input.city || null,
            emergency_phone: input.emergencyContact || null,
          });
        }
      }
    }
  });

  return db('patients').where({ id: profileId, user_id: userId }).first();
}

export async function deletePatientProfile(userId, profileId) {
  const existing = await db('patients').where({ id: profileId, user_id: userId }).first();
  if (!existing) throw createHttpError(404, 'Patient profile not found.');
  if (existing.is_primary) {
    throw createHttpError(400, 'Primary patient profile cannot be deleted.');
  }
  await db('patients').where({ id: profileId, user_id: userId }).del();
  return { deleted: true };
}

export async function listCareRequirements(userId) {
  const rows = await db('care_requirements')
    .where({ user_id: userId })
    .orderBy('is_active', 'desc')
    .orderBy('updated_at', 'desc');
  return rows.map((r) => ({ ...r, required_skills: parseJsonArray(r.required_skills) }));
}

export async function createCareRequirement(userId, input) {
  if (input.patientId) {
    const owned = await db('patients').where({ id: input.patientId, user_id: userId }).first();
    if (!owned) throw createHttpError(404, 'Selected patient profile not found.');
  }

  const id = crypto.randomUUID();
  await db('care_requirements').insert({
    id,
    user_id: userId,
    patient_id: input.patientId || null,
    patient_age: input.patientAge ?? null,
    care_type: input.careType,
    required_skills: JSON.stringify(input.requiredSkills || []),
    preferred_gender: input.preferredGender || null,
    preferred_date: input.preferredDate || null,
    preferred_start_time: normalizeTime(input.preferredStartTime),
    service_duration_hours: input.serviceDurationHours ?? null,
    area: input.area || null,
    city: input.city,
    lat: input.lat ?? null,
    lng: input.lng ?? null,
    special_requirements: input.specialRequirements || null,
    is_active: true,
  });

  const created = await db('care_requirements').where({ id, user_id: userId }).first();
  return { ...created, required_skills: parseJsonArray(created.required_skills) };
}

export async function updateCareRequirement(userId, reqId, input) {
  const existing = await db('care_requirements').where({ id: reqId, user_id: userId }).first();
  if (!existing) throw createHttpError(404, 'Care requirement not found.');

  if (input.patientId) {
    const owned = await db('patients').where({ id: input.patientId, user_id: userId }).first();
    if (!owned) throw createHttpError(404, 'Selected patient profile not found.');
  }

  await db('care_requirements')
    .where({ id: reqId, user_id: userId })
    .update({
      patient_id: input.patientId || null,
      patient_age: input.patientAge ?? null,
      care_type: input.careType,
      required_skills: JSON.stringify(input.requiredSkills || []),
      preferred_gender: input.preferredGender || null,
      preferred_date: input.preferredDate || null,
      preferred_start_time: normalizeTime(input.preferredStartTime),
      service_duration_hours: input.serviceDurationHours ?? null,
      area: input.area || null,
      city: input.city,
      lat: input.lat ?? existing.lat,
      lng: input.lng ?? existing.lng,
      special_requirements: input.specialRequirements || null,
      updated_at: db.fn.now(),
    });

  const updated = await db('care_requirements').where({ id: reqId, user_id: userId }).first();
  return { ...updated, required_skills: parseJsonArray(updated.required_skills) };
}

export async function deleteCareRequirement(userId, reqId) {
  const deleted = await db('care_requirements').where({ id: reqId, user_id: userId }).del();
  if (!deleted) throw createHttpError(404, 'Care requirement not found.');
  return { deleted: true };
}
