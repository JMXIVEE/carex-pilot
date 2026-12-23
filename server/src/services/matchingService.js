import { db } from '../config/db.js';
import { formatCaretakerPublic, parseJsonList } from './caretakerService.js';
import { scoreCaretakerMatch } from './matchingEngine.js';

export async function searchAndMatchCaretakers(filters = {}, user = null) {
  let query = db('caretakers as c')
    .join('users as u', 'u.id', 'c.user_id')
    .select('c.*', 'u.full_name')
    .where('u.is_active', true)
    .where('u.is_blocked', false);

  // Only verified caretakers appear publicly in matching (Section 6.4), unless admin inspects
  if (filters.includeUnverified && user?.role === 'admin') {
    // admin oversight view
  } else {
    query = query.where('c.verification_status', 'verified');
  }

  if (filters.city) {
    query = query.whereRaw('LOWER(c.city) LIKE ?', [`%${filters.city.trim().toLowerCase()}%`]);
  }
  if (filters.minExperience) {
    query = query.where('c.experience_years', '>=', Number(filters.minExperience));
  }
  if (filters.maxRate) {
    query = query.where('c.hourly_rate_inr', '<=', Number(filters.maxRate));
  }
  if (filters.minRating) {
    query = query.where('c.avg_rating', '>=', Number(filters.minRating));
  }
  if (filters.availableNow === 'true' || filters.availableNow === true) {
    query = query.where('c.is_available_now', true);
  }
  if (filters.preferredGender && filters.preferredGender !== 'any') {
    query = query.whereRaw('LOWER(c.gender) = ?', [filters.preferredGender.trim().toLowerCase()]);
  }

  const rows = await query.limit(100);
  const caretakerIds = rows.map((r) => r.id);

  let weeklyByCt = new Map();
  let exceptionsByCt = new Map();
  let bookingsByCt = new Map();
  let favSet = new Set();

  if (caretakerIds.length > 0) {
    const [availRows, excRows, bookRows] = await Promise.all([
      db('availability').whereIn('caretaker_id', caretakerIds).where({ is_active: true }),
      db('availability_exceptions').whereIn('caretaker_id', caretakerIds),
      db('appointments')
        .select('caretaker_id', 'slot_date', 'start_time', 'end_time')
        .whereIn('caretaker_id', caretakerIds)
        .whereIn('status', ['pending_payment', 'pending', 'requested', 'accepted', 'confirmed', 'in_progress']),
    ]);

    for (const a of availRows) {
      if (!weeklyByCt.has(a.caretaker_id)) weeklyByCt.set(a.caretaker_id, []);
      weeklyByCt.get(a.caretaker_id).push(a);
    }
    for (const e of excRows) {
      if (!exceptionsByCt.has(e.caretaker_id)) exceptionsByCt.set(e.caretaker_id, []);
      exceptionsByCt.get(e.caretaker_id).push(e);
    }
    for (const b of bookRows) {
      if (!bookingsByCt.has(b.caretaker_id)) bookingsByCt.set(b.caretaker_id, []);
      bookingsByCt.get(b.caretaker_id).push(b);
    }

    if (user?.id) {
      const favs = await db('favorites').select('caretaker_id').where({ user_id: user.id });
      favSet = new Set(favs.map((f) => f.caretaker_id));
    }
  }

  const reqSkills = Array.isArray(filters.skills)
    ? filters.skills
    : typeof filters.skills === 'string' && filters.skills.trim()
      ? filters.skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  const requirement = {
    careType: filters.careType || '',
    requiredSkills: reqSkills,
    preferredDate: filters.preferredDate || '',
    preferredStartTime: filters.preferredStartTime || '',
    serviceDurationHours: filters.durationHours ? Number(filters.durationHours) : null,
    city: filters.city || '',
    lat: filters.lat !== undefined && filters.lat !== '' ? Number(filters.lat) : null,
    lng: filters.lng !== undefined && filters.lng !== '' ? Number(filters.lng) : null,
  };

  let results = rows.map((row) => {
    const pub = formatCaretakerPublic(row);
    const match = scoreCaretakerMatch(
      {
        ...pub,
        lat: row.lat !== null ? Number(row.lat) : null,
        lng: row.lng !== null ? Number(row.lng) : null,
      },
      requirement,
      {
        availability: weeklyByCt.get(row.id) || [],
        exceptions: exceptionsByCt.get(row.id) || [],
        bookings: bookingsByCt.get(row.id) || [],
      }
    );
    return {
      ...pub,
      isFavorite: favSet.has(row.id),
      match,
    };
  });

  if (filters.q) {
    const q = filters.q.trim().toLowerCase();
    results = results.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.serviceAreaLabel.toLowerCase().includes(q) ||
        c.skills.some((s) => s.toLowerCase().includes(q)) ||
        c.careCategories.some((s) => s.toLowerCase().includes(q))
    );
  }

  if (filters.verifiedOnly === 'true' || filters.verifiedOnly === true) {
    results = results.filter((c) => c.isVerified);
  }

  const sortBy = filters.sort || 'best_match';
  results.sort((a, b) => {
    switch (sortBy) {
      case 'highest_rating':
        return b.avgRating - a.avgRating || b.reviewCount - a.reviewCount;
      case 'most_experienced':
        return b.experienceYears - a.experienceYears;
      case 'nearest':
        return (a.match.distanceKm ?? 9999) - (b.match.distanceKm ?? 9999);
      case 'available_now':
        return Number(b.isAvailableNow) - Number(a.isAvailableNow) || b.match.matchScore - a.match.matchScore;
      case 'lowest_price':
        return a.hourlyRateInr - b.hourlyRateInr;
      case 'best_match':
      default:
        return b.match.matchScore - a.match.matchScore || b.avgRating - a.avgRating;
    }
  });

  return results;
}
