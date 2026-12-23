import crypto from 'node:crypto';
import argon2 from 'argon2';

/**
 * Development-only seed data (Section 6.4).
 * - Strictly refuses to run unless NODE_ENV === 'development'.
 * - Never creates an administrator account (use `npm run admin:create`).
 * - Uses obviously fake @example.test emails and marks all rows is_demo = true.
 */
export async function seed(knex) {
  if (process.env.NODE_ENV !== 'development') {
    console.log('[SEED SKIP] Dev demo seed only runs when NODE_ENV=development.');
    return;
  }

  const existing = await knex('users').where({ is_demo: true }).first();
  if (existing) {
    console.log('[SEED] Demo data already exists; skipping.');
    return;
  }

  // Generate a random non-hardcoded password for demo seed accounts so no static credentials live in code.
  const demoSecret = crypto.randomBytes(18).toString('base64url');
  const passwordHash = await argon2.hash(demoSecret, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  const caretakers = [
    {
      name: 'Demo — Ananya Iyer',
      email: 'demo.ananya.caretaker@example.test',
      city: 'Bengaluru',
      area: 'Indiranagar',
      lat: 12.9719,
      lng: 77.6412,
      exp: 6.5,
      hourly: 450,
      daily: 2200,
      skills: ['Elderly Care', 'Medication Assistance', 'Post-Hospital Support', 'Mobility Assistance'],
      categories: ['Elderly Care', 'Post-Hospital Support', 'Medication Assistance'],
      quals: ['B.Sc. Nursing (Demo)'],
      certs: ['Basic Life Support (Demo)'],
      langs: ['English', 'Kannada', 'Tamil'],
      about: 'Demo data profile for local UI and matching verification. Experienced in senior mobility and recovery support.',
      status: 'verified',
      rating: 4.8,
      reviews: 0,
    },
    {
      name: 'Demo — Rohan Deshmukh',
      email: 'demo.rohan.caretaker@example.test',
      city: 'Bengaluru',
      area: 'Koramangala',
      lat: 12.9352,
      lng: 77.6245,
      exp: 4.0,
      hourly: 380,
      daily: 1900,
      skills: ['Disability Assistance', 'Personal Care', 'Daily Assistance', 'Companion Care'],
      categories: ['Disability Assistance', 'Personal Care', 'Daily Assistance'],
      quals: ['Diploma in Geriatric Care (Demo)'],
      certs: ['First Aid Certified (Demo)'],
      langs: ['English', 'Hindi', 'Marathi'],
      about: 'Demo data profile focused on home daily assistance and respectful disability support.',
      status: 'verified',
      rating: 4.6,
      reviews: 0,
    },
    {
      name: 'Demo — Meera Nair',
      email: 'demo.meera.caretaker@example.test',
      city: 'Bengaluru',
      area: 'Jayanagar',
      lat: 12.925,
      lng: 77.5938,
      exp: 9.0,
      hourly: 550,
      daily: 2800,
      skills: ['Elderly Care', 'Companion Care', 'Medication Assistance', 'Personal Care'],
      categories: ['Elderly Care', 'Companion Care', 'Personal Care'],
      quals: ['GNM Nursing Diploma (Demo)'],
      certs: ['Dementia Support Training (Demo)'],
      langs: ['English', 'Malayalam', 'Hindi'],
      about: 'Demo data profile specializing in compassionate long-term companion and dementia care.',
      status: 'pending',
      rating: 0,
      reviews: 0,
    },
  ];

  for (const c of caretakers) {
    const userId = crypto.randomUUID();
    const caretakerId = crypto.randomUUID();
    await knex('users').insert({
      id: userId,
      role: 'caretaker',
      full_name: c.name,
      email: c.email,
      phone: null,
      password_hash: passwordHash,
      is_active: true,
      is_blocked: false,
      is_demo: true,
    });
    await knex('caretakers').insert({
      id: caretakerId,
      user_id: userId,
      gender: c.name.includes('Rohan') ? 'male' : 'female',
      experience_years: c.exp,
      skills: JSON.stringify(c.skills),
      care_categories: JSON.stringify(c.categories),
      qualifications: JSON.stringify(c.quals),
      certifications: JSON.stringify(c.certs),
      languages: JSON.stringify(c.langs),
      service_location: `${c.area}, ${c.city}`,
      area: c.area,
      city: c.city,
      lat: c.lat,
      lng: c.lng,
      hourly_rate_inr: c.hourly,
      daily_rate_inr: c.daily,
      about: c.about,
      verification_status: c.status,
      is_available_now: true,
      avg_rating: c.rating,
      review_count: c.reviews,
      is_demo: true,
    });
    for (const day of [1, 2, 3, 4, 5, 6]) {
      await knex('availability').insert({
        id: crypto.randomUUID(),
        caretaker_id: caretakerId,
        day_of_week: day,
        start_time: '08:00:00',
        end_time: '18:00:00',
        is_active: true,
      });
    }
  }

  console.log('[SEED] Inserted 3 labeled Demo caretaker profiles (random passwords, not printed).');
}
