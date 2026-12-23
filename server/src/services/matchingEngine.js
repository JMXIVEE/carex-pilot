import { haversineKm } from './mapsService.js';

export const EXPERIENCE_CEILING_YEARS = 10;

export const MATCH_WEIGHTS = Object.freeze({
  careRequirement: 0.3,
  skills: 0.2,
  experience: 0.15,
  availability: 0.15,
  location: 0.1,
  rating: 0.05,
  verification: 0.05,
});

function norm(str) {
  return String(str || '').trim().toLowerCase();
}

function toMinutes(timeStr) {
  if (!timeStr) return null;
  const parts = String(timeStr).split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1] || 0);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

/**
 * Deterministic, transparent caretaker matching engine (Section 9).
 * Missing criteria are marked "insufficient_data", excluded, and remaining weights renormalized.
 */
export function scoreCaretakerMatch(caretaker, requirement = {}, context = {}) {
  const criteria = [];
  const excludedCriteria = [];
  const reasons = [];

  const caretakerSkills = (caretaker.skills || []).map(norm).filter(Boolean);
  const caretakerCategories = (caretaker.careCategories || []).map(norm).filter(Boolean);

  // 1. Care Requirement Match (30%)
  const requestedType = norm(requirement.careType);
  if (!requestedType) {
    excludedCriteria.push({ key: 'careRequirement', reason: 'No care category specified in requirements.' });
  } else if (caretakerCategories.length === 0 && caretakerSkills.length === 0) {
    excludedCriteria.push({ key: 'careRequirement', reason: 'Caretaker has not listed care categories or skills.' });
  } else {
    const exactCat = caretakerCategories.includes(requestedType);
    const skillCat = caretakerSkills.includes(requestedType);
    const score = exactCat ? 1 : skillCat ? 0.85 : 0;
    const reason = exactCat
      ? `Specializes in ${requirement.careType}`
      : skillCat
        ? `Lists ${requirement.careType} in skills`
        : `Does not list ${requirement.careType}`;
    criteria.push({ key: 'careRequirement', label: 'Care Requirement', weight: MATCH_WEIGHTS.careRequirement, score, reason });
    if (score >= 0.85) reasons.push(reason);
  }

  // 2. Skills Match (20%)
  const requiredSkills = (requirement.requiredSkills || []).map(norm).filter(Boolean);
  if (requiredSkills.length === 0) {
    excludedCriteria.push({ key: 'skills', reason: 'No specific skills requested.' });
  } else if (caretakerSkills.length === 0) {
    excludedCriteria.push({ key: 'skills', reason: 'Caretaker has not listed skills yet.' });
  } else {
    const matched = requiredSkills.filter((sk) => caretakerSkills.includes(sk));
    const score = matched.length / requiredSkills.length;
    const reason =
      matched.length > 0
        ? `Matches ${matched.length}/${requiredSkills.length} required skills`
        : 'No overlap with requested skills';
    criteria.push({ key: 'skills', label: 'Skills Match', weight: MATCH_WEIGHTS.skills, score, reason });
    if (score >= 0.5) reasons.push(reason);
  }

  // 3. Experience (15%) — capped at EXPERIENCE_CEILING_YEARS (10 yrs)
  const hasExp = caretaker.experienceYears !== null && caretaker.experienceYears !== undefined;
  if (!hasExp) {
    excludedCriteria.push({ key: 'experience', reason: 'Experience not provided.' });
  } else {
    const years = Math.max(0, Number(caretaker.experienceYears));
    const score = Math.min(years, EXPERIENCE_CEILING_YEARS) / EXPERIENCE_CEILING_YEARS;
    const reason = `${years} year${years === 1 ? '' : 's'} of caregiving experience`;
    criteria.push({ key: 'experience', label: 'Experience', weight: MATCH_WEIGHTS.experience, score, reason });
    if (years >= 2) reasons.push(reason);
  }

  // 4. Availability (15%) — real weekly schedule, exceptions, and existing booked slots
  const reqDate = requirement.preferredDate;
  const reqStart = toMinutes(requirement.preferredStartTime);
  const reqDuration = Number(requirement.serviceDurationHours || 0);
  const weekly = context.availability || [];
  const exceptions = context.exceptions || [];
  const bookings = context.bookings || [];

  if (!reqDate || reqStart === null) {
    excludedCriteria.push({ key: 'availability', reason: 'No preferred date/time requested.' });
  } else {
    const dayOfWeek = new Date(`${reqDate}T00:00:00Z`).getUTCDay();
    const reqEnd = reqStart + Math.max(60, Math.round((reqDuration || 2) * 60));

    const blockedByException = exceptions.some((ex) => {
      if (String(ex.exception_date).slice(0, 10) !== reqDate) return false;
      if (ex.exception_type !== 'leave' && ex.exception_type !== 'unavailable') return false;
      if (!ex.start_time || !ex.end_time) return true;
      const exS = toMinutes(ex.start_time);
      const exE = toMinutes(ex.end_time);
      return reqStart < exE && reqEnd > exS;
    });

    const conflictingBooking = bookings.some((bk) => {
      if (String(bk.slot_date).slice(0, 10) !== reqDate) return false;
      const bkS = toMinutes(bk.start_time);
      const bkE = toMinutes(bk.end_time);
      return reqStart < bkE && reqEnd > bkS;
    });

    if (blockedByException || conflictingBooking) {
      criteria.push({
        key: 'availability',
        label: 'Availability',
        weight: MATCH_WEIGHTS.availability,
        score: 0,
        reason: blockedByException ? 'On leave or unavailable on selected date' : 'Already booked during requested slot',
      });
    } else if (weekly.length === 0) {
      excludedCriteria.push({ key: 'availability', reason: 'Caretaker has not set a weekly schedule yet.' });
    } else {
      const daySlots = weekly.filter((s) => Number(s.day_of_week) === dayOfWeek && s.is_active);
      const fullCover = daySlots.some(
        (s) => toMinutes(s.start_time) <= reqStart && toMinutes(s.end_time) >= reqEnd
      );
      const partialCover = daySlots.some(
        (s) => toMinutes(s.start_time) < reqEnd && toMinutes(s.end_time) > reqStart
      );
      const score = fullCover ? 1 : partialCover ? 0.5 : 0;
      const reason = fullCover
        ? 'Available during requested hours'
        : partialCover
          ? 'Partially available during requested hours'
          : 'Not scheduled on requested day/time';
      criteria.push({ key: 'availability', label: 'Availability', weight: MATCH_WEIGHTS.availability, score, reason });
      if (fullCover) reasons.push(reason);
    }
  }

  // 5. Location (10%) — exact Haversine/Maps distance when coords exist, else city match
  let distanceKm = null;
  if (
    requirement.lat != null &&
    requirement.lng != null &&
    caretaker.lat != null &&
    caretaker.lng != null
  ) {
    distanceKm = haversineKm(requirement.lat, requirement.lng, caretaker.lat, caretaker.lng);
    // 0 km -> 1.0, linearly tapering to 0 at 25+ km
    const score = Math.max(0, Math.min(1, 1 - distanceKm / 25));
    const reason = `${distanceKm} km away (approx.)`;
    criteria.push({ key: 'location', label: 'Location', weight: MATCH_WEIGHTS.location, score, reason });
    reasons.push(reason);
  } else if (requirement.city && caretaker.city) {
    const sameCity = norm(requirement.city) === norm(caretaker.city);
    const score = sameCity ? 0.8 : 0.1;
    const reason = sameCity ? `Serves ${caretaker.city}` : `Located in ${caretaker.city}`;
    criteria.push({ key: 'location', label: 'Location', weight: MATCH_WEIGHTS.location, score, reason });
    if (sameCity) reasons.push(reason);
  } else {
    excludedCriteria.push({ key: 'location', reason: 'Location coordinates or city missing.' });
  }

  // 6. Rating (5%) — real reviews only; never invent a rating
  const reviewCount = Number(caretaker.reviewCount || 0);
  const avgRating = Number(caretaker.avgRating || 0);
  if (reviewCount === 0 || avgRating <= 0) {
    excludedCriteria.push({ key: 'rating', reason: 'No completed reviews yet (insufficient data).' });
  } else {
    const score = Math.max(0, Math.min(1, avgRating / 5));
    const reason = `${avgRating.toFixed(1)}/5 from ${reviewCount} review${reviewCount === 1 ? '' : 's'}`;
    criteria.push({ key: 'rating', label: 'Rating', weight: MATCH_WEIGHTS.rating, score, reason });
    if (avgRating >= 4) reasons.push(reason);
  }

  // 7. Verification (5%)
  const isVerified = caretaker.verificationStatus === 'verified';
  const vScore = isVerified ? 1 : 0;
  const vReason = isVerified ? 'Verified caretaker' : 'Verification pending review';
  criteria.push({ key: 'verification', label: 'Verification', weight: MATCH_WEIGHTS.verification, score: vScore, reason: vReason });
  if (isVerified) reasons.push('Verified caretaker');

  // Renormalize weights over included criteria
  const activeWeightSum = criteria.reduce((sum, c) => sum + c.weight, 0);
  const totalRaw =
    activeWeightSum > 0
      ? criteria.reduce((sum, c) => sum + c.score * (c.weight / activeWeightSum), 0)
      : 0;
  const matchScore = Math.round(totalRaw * 100);

  return {
    matchScore,
    distanceKm,
    breakdown: criteria.map((c) => ({
      ...c,
      effectiveWeight: activeWeightSum > 0 ? Math.round((c.weight / activeWeightSum) * 1000) / 10 : 0,
      contribution: activeWeightSum > 0 ? Math.round(c.score * (c.weight / activeWeightSum) * 1000) / 10 : 0,
    })),
    excludedCriteria,
    reasons,
    renormalized: excludedCriteria.length > 0,
  };
}
