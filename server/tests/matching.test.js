import assert from 'node:assert/strict';
import test from 'node:test';
import { scoreCaretakerMatch } from '../src/services/matchingEngine.js';

test('Matching score matches hand calculation with all 7 criteria present', () => {
  // Hand calculation:
  // CareReq: exact match = 1.0 * 0.30 = 0.300
  // Skills: 1 of 2 matched = 0.5 * 0.20 = 0.100
  // Experience: 5 / 10 years = 0.5 * 0.15 = 0.075
  // Availability: full cover = 1.0 * 0.15 = 0.150
  // Location: same coords (0 km) = 1.0 * 0.10 = 0.100
  // Rating: 4.0 / 5.0 = 0.8 * 0.05 = 0.040
  // Verification: verified = 1.0 * 0.05 = 0.050
  // Sum = 0.815 => rounded 82%
  const result = scoreCaretakerMatch(
    {
      careCategories: ['Elderly Care'],
      skills: ['Medication Assistance', 'Companion Care'],
      experienceYears: 5,
      lat: 12.9719,
      lng: 77.6412,
      city: 'Bengaluru',
      avgRating: 4.0,
      reviewCount: 4,
      verificationStatus: 'verified',
    },
    {
      careType: 'Elderly Care',
      requiredSkills: ['Medication Assistance', 'Mobility Assistance'],
      preferredDate: '2026-12-21', // Monday (day 1)
      preferredStartTime: '09:00',
      serviceDurationHours: 2,
      lat: 12.9719,
      lng: 77.6412,
      city: 'Bengaluru',
    },
    {
      availability: [{ day_of_week: 1, start_time: '08:00:00', end_time: '18:00:00', is_active: 1 }],
      exceptions: [],
      bookings: [],
    }
  );

  assert.equal(result.matchScore, 82);
  assert.equal(result.excludedCriteria.length, 0);
  assert.equal(result.renormalized, false);
  assert.equal(result.distanceKm, 0);
});

test('Missing data excludes criteria and renormalizes remaining weights accurately', () => {
  // Provided:
  // CareReq: 1.0 (w=0.30)
  // Experience: 10 yrs -> 1.0 (w=0.15)
  // Verification: verified -> 1.0 (w=0.05)
  // Excluded: skills, availability, location, rating (total active weight = 0.50)
  // Renormalized score = (0.30 + 0.15 + 0.05) / 0.50 = 1.0 => 100%
  const result = scoreCaretakerMatch(
    {
      careCategories: ['Post-Hospital Support'],
      skills: [],
      experienceYears: 12, // capped at 10
      city: null,
      lat: null,
      lng: null,
      avgRating: 0,
      reviewCount: 0,
      verificationStatus: 'verified',
    },
    {
      careType: 'Post-Hospital Support',
      requiredSkills: [],
      preferredDate: '',
      preferredStartTime: '',
      city: '',
    }
  );

  assert.equal(result.matchScore, 100);
  assert.equal(result.renormalized, true);
  assert.equal(result.excludedCriteria.length, 4);
  const expItem = result.breakdown.find((b) => b.key === 'experience');
  assert.equal(expItem.score, 1, 'Experience must cap at 10 years');
});

test('Conflicting booking lowers availability sub-score to 0', () => {
  const result = scoreCaretakerMatch(
    {
      careCategories: ['Elderly Care'],
      skills: ['Elderly Care'],
      experienceYears: 10,
      city: 'Bengaluru',
      verificationStatus: 'verified',
      reviewCount: 0,
    },
    {
      careType: 'Elderly Care',
      requiredSkills: ['Elderly Care'],
      preferredDate: '2026-12-21',
      preferredStartTime: '10:00',
      serviceDurationHours: 2,
      city: 'Bengaluru',
    },
    {
      availability: [{ day_of_week: 1, start_time: '08:00:00', end_time: '18:00:00', is_active: 1 }],
      exceptions: [],
      bookings: [{ slot_date: '2026-12-21', start_time: '09:00:00', end_time: '11:30:00' }],
    }
  );
  const avail = result.breakdown.find((b) => b.key === 'availability');
  assert.equal(avail.score, 0);
  assert.match(avail.reason, /already booked/i);
});
