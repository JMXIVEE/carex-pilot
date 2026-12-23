import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { createHttpError } from '../middleware/errorHandler.js';

export function parseJsonList(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const p = JSON.parse(val);
      return Array.isArray(p) ? p : [];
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

export function formatCaretakerPublic(row) {
  return {
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name,
    gender: row.gender,
    experienceYears: Number(row.experience_years || 0),
    skills: parseJsonList(row.skills),
    careCategories: parseJsonList(row.care_categories),
    qualifications: parseJsonList(row.qualifications),
    certifications: parseJsonList(row.certifications),
    languages: parseJsonList(row.languages),
    area: row.area || null,
    city: row.city || null,
    // Public view shows area/city & approximate distance only — never exact address or private docs
    serviceAreaLabel: [row.area, row.city].filter(Boolean).join(', ') || row.service_location || 'Area not listed',
    hourlyRateInr: Number(row.hourly_rate_inr || 0),
    dailyRateInr: Number(row.daily_rate_inr || 0),
    about: row.about || '',
    photoUrl: row.profile_photo_path ? `/api/media/photos/${row.profile_photo_path}` : null,
    verificationStatus: row.verification_status,
    isVerified: row.verification_status === 'verified',
    isAvailableNow: Boolean(row.is_available_now),
    avgRating: Number(row.avg_rating || 0),
    reviewCount: Number(row.review_count || 0),
    isDemo: Boolean(row.is_demo),
  };
}

export async function getCaretakerByUserId(userId) {
  const row = await db('caretakers as c')
    .join('users as u', 'u.id', 'c.user_id')
    .select('c.*', 'u.full_name', 'u.email', 'u.phone')
    .where('c.user_id', userId)
    .first();

  if (!row) throw createHttpError(404, 'Caretaker profile not found.');

  const availability = await db('availability')
    .where({ caretaker_id: row.id })
    .orderBy('day_of_week', 'asc')
    .orderBy('start_time', 'asc');

  const exceptions = await db('availability_exceptions')
    .where({ caretaker_id: row.id })
    .orderBy('exception_date', 'desc')
    .limit(60);

  return {
    ...formatCaretakerPublic(row),
    email: row.email,
    phone: row.phone,
    serviceLocation: row.service_location,
    lat: row.lat !== null ? Number(row.lat) : null,
    lng: row.lng !== null ? Number(row.lng) : null,
    availability,
    exceptions,
  };
}

export async function getCaretakerPublicById(caretakerId) {
  const row = await db('caretakers as c')
    .join('users as u', 'u.id', 'c.user_id')
    .select('c.*', 'u.full_name', 'u.is_active', 'u.is_blocked')
    .where('c.id', caretakerId)
    .first();

  if (!row || !row.is_active || row.is_blocked) {
    throw createHttpError(404, 'Caretaker not found.');
  }

  const availability = await db('availability')
    .select('day_of_week', 'start_time', 'end_time', 'is_active')
    .where({ caretaker_id: row.id, is_active: true })
    .orderBy('day_of_week', 'asc');

  const reviews = await db('reviews as r')
    .join('users as u', 'u.id', 'r.patient_user_id')
    .select(
      'r.id',
      'r.professionalism',
      'r.punctuality',
      'r.care_quality',
      'r.communication',
      'r.overall_experience',
      'r.average_score',
      'r.comment',
      'r.created_at',
      'u.full_name as reviewer_name'
    )
    .where({ 'r.caretaker_id': row.id, 'r.is_hidden': false })
    .orderBy('r.created_at', 'desc')
    .limit(30);

  return {
    ...formatCaretakerPublic(row),
    availability,
    reviews,
  };
}

export async function updateCaretakerProfile(userId, input) {
  const existing = await db('caretakers').where({ user_id: userId }).first();
  if (!existing) throw createHttpError(404, 'Caretaker profile not found.');

  await db.transaction(async (trx) => {
    if (input.fullName !== undefined || input.phone !== undefined) {
      await trx('users')
        .where({ id: userId })
        .update({
          ...(input.fullName !== undefined ? { full_name: input.fullName } : {}),
          ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
          updated_at: trx.fn.now(),
        });
    }

    await trx('caretakers')
      .where({ id: existing.id })
      .update({
        gender: input.gender ?? existing.gender,
        experience_years: input.experienceYears ?? existing.experience_years,
        skills: JSON.stringify(input.skills ?? parseJsonList(existing.skills)),
        care_categories: JSON.stringify(
          input.careCategories ?? parseJsonList(existing.care_categories)
        ),
        qualifications: JSON.stringify(
          input.qualifications ?? parseJsonList(existing.qualifications)
        ),
        certifications: JSON.stringify(
          input.certifications ?? parseJsonList(existing.certifications)
        ),
        languages: JSON.stringify(input.languages ?? parseJsonList(existing.languages)),
        service_location: input.serviceLocation ?? existing.service_location,
        area: input.area ?? existing.area,
        city: input.city ?? existing.city,
        lat: input.lat !== undefined ? input.lat : existing.lat,
        lng: input.lng !== undefined ? input.lng : existing.lng,
        hourly_rate_inr: input.hourlyRateInr ?? existing.hourly_rate_inr,
        daily_rate_inr: input.dailyRateInr ?? existing.daily_rate_inr,
        about: input.about ?? existing.about,
        is_available_now:
          input.isAvailableNow !== undefined ? input.isAvailableNow : existing.is_available_now,
        updated_at: trx.fn.now(),
      });
  });

  return getCaretakerByUserId(userId);
}

/**
 * Validates and re-encodes caretaker profile photo with sharp (strips EXIF, prevents polyglots).
 */
export async function saveCaretakerPhoto(userId, file) {
  if (!file?.buffer) throw createHttpError(400, 'Select an image file to upload.');

  const caretaker = await db('caretakers').where({ user_id: userId }).first();
  if (!caretaker) throw createHttpError(404, 'Caretaker profile not found.');

  // Verify magic bytes for JPEG/PNG/WebP
  const b = file.buffer;
  const isJpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const isWebp =
    b.subarray(0, 4).toString('ascii') === 'RIFF' &&
    b.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isJpeg && !isPng && !isWebp) {
    throw createHttpError(400, 'Only valid JPG, PNG, or WebP images are accepted.');
  }

  const photosDir = path.join(env.privateStorageAbsDir, 'photos');
  await fs.mkdir(photosDir, { recursive: true });

  const safeName = `${crypto.randomUUID()}.webp`;
  const destPath = path.join(photosDir, safeName);

  // Decode, auto-orient, resize, strip metadata, and re-encode safely
  await sharp(file.buffer)
    .rotate()
    .resize(480, 480, { fit: 'cover', position: 'attention' })
    .webp({ quality: 82 })
    .toFile(destPath);

  if (caretaker.profile_photo_path) {
    const oldPath = path.join(photosDir, path.basename(caretaker.profile_photo_path));
    await fs.unlink(oldPath).catch(() => {});
  }

  await db('caretakers')
    .where({ id: caretaker.id })
    .update({ profile_photo_path: safeName, updated_at: db.fn.now() });

  await db('users')
    .where({ id: userId })
    .update({ profile_photo_path: safeName, updated_at: db.fn.now() });

  return { photoUrl: `/api/media/photos/${safeName}` };
}

export async function replaceWeeklyAvailability(userId, slots) {
  const caretaker = await db('caretakers').where({ user_id: userId }).first();
  if (!caretaker) throw createHttpError(404, 'Caretaker profile not found.');

  for (const s of slots) {
    const st = normalizeTime(s.startTime);
    const et = normalizeTime(s.endTime);
    if (st >= et) {
      throw createHttpError(400, 'Each availability slot must end after it starts.');
    }
  }

  await db.transaction(async (trx) => {
    await trx('availability').where({ caretaker_id: caretaker.id }).del();
    if (slots.length > 0) {
      await trx('availability').insert(
        slots.map((s) => ({
          id: crypto.randomUUID(),
          caretaker_id: caretaker.id,
          day_of_week: s.dayOfWeek,
          start_time: normalizeTime(s.startTime),
          end_time: normalizeTime(s.endTime),
          is_active: s.isActive !== false,
        }))
      );
    }
  });

  return db('availability')
    .where({ caretaker_id: caretaker.id })
    .orderBy('day_of_week', 'asc')
    .orderBy('start_time', 'asc');
}

export async function addAvailabilityException(userId, input) {
  const caretaker = await db('caretakers').where({ user_id: userId }).first();
  if (!caretaker) throw createHttpError(404, 'Caretaker profile not found.');

  const id = crypto.randomUUID();
  await db('availability_exceptions').insert({
    id,
    caretaker_id: caretaker.id,
    exception_date: input.exceptionDate,
    start_time: normalizeTime(input.startTime),
    end_time: normalizeTime(input.endTime),
    exception_type: input.exceptionType,
    note: input.note || null,
  });

  return db('availability_exceptions').where({ id, caretaker_id: caretaker.id }).first();
}

export async function deleteAvailabilityException(userId, exceptionId) {
  const caretaker = await db('caretakers').where({ user_id: userId }).first();
  if (!caretaker) throw createHttpError(404, 'Caretaker profile not found.');

  const deleted = await db('availability_exceptions')
    .where({ id: exceptionId, caretaker_id: caretaker.id })
    .del();
  if (!deleted) throw createHttpError(404, 'Availability exception not found.');
  return { deleted: true };
}
