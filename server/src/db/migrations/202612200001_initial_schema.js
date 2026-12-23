/**
 * CAREX PILOT — Initial MySQL 8.0 Schema Migration
 * Covers all 22 required tables from Section 22 plus supporting operational tables.
 */

export async function up(knex) {
  // 1. users
  await knex.schema.createTable('users', (t) => {
    t.uuid('id').primary();
    t.enum('role', ['patient', 'caretaker', 'admin']).notNullable().index();
    t.string('full_name', 120).notNullable();
    t.string('email', 190).notNullable().unique();
    t.string('phone', 25).nullable();
    t.string('password_hash', 255).notNullable();
    t.boolean('is_active').notNullable().defaultTo(true);
    t.boolean('is_blocked').notNullable().defaultTo(false);
    t.timestamp('email_verified_at').nullable();
    t.integer('failed_login_attempts').notNullable().defaultTo(0);
    t.timestamp('locked_until').nullable();
    t.timestamp('last_login_at').nullable();
    t.boolean('is_demo').notNullable().defaultTo(false);
    t.timestamps(true, true);
  });

  // 2. sessions (opaque server-side session tokens stored as SHA-256 hash)
  await knex.schema.createTable('sessions', (t) => {
    t.uuid('id').primary();
    t.string('token_hash', 64).notNullable().unique();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('csrf_token', 64).notNullable();
    t.boolean('remember_me').notNullable().defaultTo(false);
    t.timestamp('expires_at').notNullable().index();
    t.string('ip_coarse', 64).nullable();
    t.string('device_label', 120).nullable();
    t.timestamp('revoked_at').nullable();
    t.timestamps(true, true);
    t.index(['user_id', 'revoked_at']);
  });

  // 3. password_resets (single-use, SHA-256 hashed, expiring tokens)
  await knex.schema.createTable('password_resets', (t) => {
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('token_hash', 64).notNullable().unique();
    t.timestamp('expires_at').notNullable().index();
    t.timestamp('used_at').nullable();
    t.timestamps(true, true);
  });

  // 4. auth_events (NEVER stores passwords, hashes, reset tokens, or cookies)
  await knex.schema.createTable('auth_events', (t) => {
    t.uuid('id').primary();
    t.uuid('user_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    t.string('email_submitted', 190).notNullable().index();
    t.string('role_hint', 20).nullable();
    t.string('actual_role', 20).nullable();
    t.enum('event_type', [
      'register',
      'login_success',
      'login_failure',
      'login_lockout',
      'logout',
      'password_reset_request',
      'password_reset_complete',
    ]).notNullable().index();
    t.boolean('success').notNullable().defaultTo(false);
    t.string('reason', 120).nullable();
    t.string('ip_coarse', 64).nullable();
    t.string('device_label', 120).nullable();
    t.boolean('owner_notified').notNullable().defaultTo(false);
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now()).index();
  });

  // 5. guardians
  await knex.schema.createTable('guardians', (t) => {
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().unique().references('id').inTable('users').onDelete('CASCADE');
    t.string('relationship', 60).nullable();
    t.string('emergency_phone', 25).nullable();
    t.string('city', 80).nullable();
    t.timestamps(true, true);
  });

  // 6. patients (Family Care plan supports multiple profiles per user)
  await knex.schema.createTable('patients', (t) => {
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.boolean('is_primary').notNullable().defaultTo(true);
    t.string('full_name', 120).notNullable();
    t.integer('age').nullable();
    t.date('date_of_birth').nullable();
    t.string('gender', 30).nullable();
    t.string('address', 255).nullable();
    t.string('area', 120).nullable();
    t.string('city', 80).nullable().index();
    t.decimal('lat', 10, 7).nullable();
    t.decimal('lng', 10, 7).nullable();
    t.text('mobility_requirements').nullable();
    t.text('care_assistance_requirements').nullable();
    t.boolean('medication_assistance').notNullable().defaultTo(false);
    t.boolean('personal_care_requirements').notNullable().defaultTo(false);
    t.string('preferred_caretaker', 120).nullable();
    t.string('preferred_timing', 120).nullable();
    t.string('emergency_contact', 120).nullable();
    t.text('additional_notes').nullable();
    t.boolean('is_demo').notNullable().defaultTo(false);
    t.timestamps(true, true);
    t.index(['user_id', 'is_primary']);
  });

  // 7. caretakers
  await knex.schema.createTable('caretakers', (t) => {
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().unique().references('id').inTable('users').onDelete('CASCADE');
    t.string('gender', 30).nullable();
    t.decimal('experience_years', 4, 1).notNullable().defaultTo(0);
    t.json('skills').nullable();
    t.json('care_categories').nullable();
    t.json('qualifications').nullable();
    t.json('certifications').nullable();
    t.json('languages').nullable();
    t.string('service_location', 180).nullable();
    t.string('area', 120).nullable();
    t.string('city', 80).nullable().index();
    t.decimal('lat', 10, 7).nullable();
    t.decimal('lng', 10, 7).nullable();
    t.integer('hourly_rate_inr').notNullable().defaultTo(350);
    t.integer('daily_rate_inr').notNullable().defaultTo(1800);
    t.text('about').nullable();
    t.string('profile_photo_path', 255).nullable();
    t.enum('verification_status', [
      'pending',
      'uploaded',
      'ai_reviewed',
      'admin_review_pending',
      'verified',
      'rejected',
      'resubmission_required',
    ]).notNullable().defaultTo('pending').index();
    t.boolean('is_available_now').notNullable().defaultTo(true);
    t.decimal('avg_rating', 3, 2).notNullable().defaultTo(0);
    t.integer('review_count').notNullable().defaultTo(0);
    t.boolean('is_demo').notNullable().defaultTo(false);
    t.timestamps(true, true);
  });

  // 8. care_requirements
  await knex.schema.createTable('care_requirements', (t) => {
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('patient_id').nullable().references('id').inTable('patients').onDelete('SET NULL');
    t.integer('patient_age').nullable();
    t.string('care_type', 80).notNullable().index();
    t.json('required_skills').nullable();
    t.string('preferred_gender', 30).nullable();
    t.date('preferred_date').nullable();
    t.time('preferred_start_time').nullable();
    t.decimal('service_duration_hours', 4, 1).nullable();
    t.string('area', 120).nullable();
    t.string('city', 80).nullable().index();
    t.decimal('lat', 10, 7).nullable();
    t.decimal('lng', 10, 7).nullable();
    t.text('special_requirements').nullable();
    t.boolean('is_active').notNullable().defaultTo(true);
    t.timestamps(true, true);
  });

  // 9. caretaker_documents (stored outside public directory)
  await knex.schema.createTable('caretaker_documents', (t) => {
    t.uuid('id').primary();
    t.uuid('caretaker_id').notNullable().references('id').inTable('caretakers').onDelete('CASCADE');
    t.enum('document_type', [
      'degree_certificate',
      'caregiving_certificate',
      'training_certificate',
      'experience_certificate',
      'id_proof',
      'other',
    ]).notNullable();
    t.string('original_filename', 200).notNullable();
    t.string('stored_filename', 200).notNullable().unique();
    t.string('mime_type', 80).notNullable();
    t.integer('file_size_bytes').notNullable();
    t.string('sha256_hash', 64).notNullable();
    t.enum('status', [
      'pending',
      'uploaded',
      'ai_reviewed',
      'admin_review_pending',
      'verified',
      'rejected',
      'resubmission_required',
    ]).notNullable().defaultTo('uploaded').index();
    t.string('virus_scan_status', 40).notNullable().defaultTo('not_configured');
    t.timestamps(true, true);
  });

  // 10. document_verifications
  await knex.schema.createTable('document_verifications', (t) => {
    t.uuid('id').primary();
    t.uuid('document_id').notNullable().references('id').inTable('caretaker_documents').onDelete('CASCADE');
    t.uuid('caretaker_id').notNullable().references('id').inTable('caretakers').onDelete('CASCADE');
    t.json('extracted_json').nullable();
    t.json('analysis_json').nullable();
    t.json('issues_json').nullable();
    t.enum('ai_recommendation', ['approve', 'manual_review', 'reject', 'resubmit']).nullable();
    t.boolean('is_mock_ai').notNullable().defaultTo(false);
    t.string('model_name', 80).nullable();
    t.uuid('reviewed_by').nullable().references('id').inTable('users').onDelete('SET NULL');
    t.enum('admin_decision', ['approved', 'rejected', 'resubmission_required']).nullable();
    t.text('admin_notes').nullable();
    t.timestamp('reviewed_at').nullable();
    t.timestamps(true, true);
    t.index(['caretaker_id', 'admin_decision']);
  });

  // 11. availability (weekly recurring schedule)
  await knex.schema.createTable('availability', (t) => {
    t.uuid('id').primary();
    t.uuid('caretaker_id').notNullable().references('id').inTable('caretakers').onDelete('CASCADE');
    t.tinyint('day_of_week').notNullable(); // 0=Sunday .. 6=Saturday
    t.time('start_time').notNullable();
    t.time('end_time').notNullable();
    t.boolean('is_active').notNullable().defaultTo(true);
    t.timestamps(true, true);
    t.unique(['caretaker_id', 'day_of_week', 'start_time', 'end_time'], 'uq_caretaker_weekly_slot');
  });

  // 12. availability_exceptions (leave, blocked dates, extra slots)
  await knex.schema.createTable('availability_exceptions', (t) => {
    t.uuid('id').primary();
    t.uuid('caretaker_id').notNullable().references('id').inTable('caretakers').onDelete('CASCADE');
    t.date('exception_date').notNullable().index();
    t.time('start_time').nullable();
    t.time('end_time').nullable();
    t.enum('exception_type', ['leave', 'unavailable', 'extra']).notNullable();
    t.string('note', 200).nullable();
    t.timestamps(true, true);
  });

  // 13. subscriptions
  await knex.schema.createTable('subscriptions', (t) => {
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.enum('plan', ['free', 'premium', 'family']).notNullable().defaultTo('free');
    t.enum('status', ['active', 'pending_payment', 'cancelled', 'expired']).notNullable().defaultTo('active');
    t.integer('price_inr').notNullable().defaultTo(0);
    t.timestamp('starts_at').nullable();
    t.timestamp('expires_at').nullable();
    t.timestamp('cancelled_at').nullable();
    t.boolean('auto_renew').notNullable().defaultTo(false);
    t.timestamps(true, true);
    t.index(['user_id', 'status']);
  });

  // 14. appointments
  await knex.schema.createTable('appointments', (t) => {
    t.uuid('id').primary();
    t.uuid('patient_user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('patient_id').nullable().references('id').inTable('patients').onDelete('SET NULL');
    t.uuid('caretaker_id').notNullable().references('id').inTable('caretakers').onDelete('CASCADE');
    t.uuid('requirement_id').nullable().references('id').inTable('care_requirements').onDelete('SET NULL');
    t.string('service_type', 80).notNullable();
    t.date('slot_date').notNullable().index();
    t.time('start_time').notNullable();
    t.time('end_time').notNullable();
    // Non-null only while slot is actively held; cleared on rejected/cancelled for DB-level concurrency guard
    t.string('active_slot_key', 120).nullable().unique();
    t.enum('status', [
      'pending_payment',
      'pending',
      'requested',
      'accepted',
      'rejected',
      'confirmed',
      'in_progress',
      'completed',
      'cancelled',
    ]).notNullable().defaultTo('requested').index();
    t.integer('amount_inr').notNullable().defaultTo(0);
    t.boolean('payment_required').notNullable().defaultTo(false);
    t.boolean('is_instant_care').notNullable().defaultTo(false);
    t.text('care_notes').nullable();
    t.string('address_snapshot', 255).nullable();
    t.string('area_snapshot', 120).nullable();
    t.string('city_snapshot', 80).nullable();
    t.boolean('is_demo').notNullable().defaultTo(false);
    t.timestamps(true, true);
    t.index(['caretaker_id', 'slot_date', 'status']);
  });

  // 15. instant_care_requests
  await knex.schema.createTable('instant_care_requests', (t) => {
    t.uuid('id').primary();
    t.uuid('patient_user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('patient_id').nullable().references('id').inTable('patients').onDelete('SET NULL');
    t.uuid('caretaker_id').nullable().references('id').inTable('caretakers').onDelete('SET NULL');
    t.uuid('appointment_id').nullable().references('id').inTable('appointments').onDelete('SET NULL');
    t.string('care_type', 80).notNullable();
    t.string('area', 120).nullable();
    t.string('city', 80).notNullable();
    t.decimal('lat', 10, 7).nullable();
    t.decimal('lng', 10, 7).nullable();
    t.date('preferred_date').notNullable();
    t.time('preferred_time').notNullable();
    t.decimal('duration_hours', 4, 1).notNullable().defaultTo(2);
    t.integer('fee_inr').notNullable().defaultTo(99);
    t.enum('status', [
      'pending_payment',
      'searching',
      'requested',
      'accepted',
      'expired',
      'cancelled',
      'refunded',
    ]).notNullable().defaultTo('pending_payment').index();
    t.timestamp('expires_at').nullable().index();
    t.text('notes').nullable();
    t.boolean('is_mock_refund').notNullable().defaultTo(false);
    t.timestamps(true, true);
  });

  // 16. payments
  await knex.schema.createTable('payments', (t) => {
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('appointment_id').nullable().references('id').inTable('appointments').onDelete('SET NULL');
    t.uuid('subscription_id').nullable().references('id').inTable('subscriptions').onDelete('SET NULL');
    t.uuid('instant_care_request_id').nullable().references('id').inTable('instant_care_requests').onDelete('SET NULL');
    t.enum('purpose', ['subscription', 'instant_care', 'booking']).notNullable();
    t.integer('amount_inr').notNullable();
    t.string('currency', 8).notNullable().defaultTo('INR');
    t.enum('gateway', ['razorpay', 'mock']).notNullable().defaultTo('mock');
    t.string('gateway_order_id', 120).notNullable().unique();
    t.string('gateway_payment_id', 120).nullable().unique();
    t.enum('status', ['pending', 'initiated', 'successful', 'failed', 'refunded', 'cancelled'])
      .notNullable()
      .defaultTo('initiated')
      .index();
    t.string('payment_method', 60).nullable();
    t.string('failure_reason', 255).nullable();
    t.string('receipt_ref', 40).notNullable().unique();
    t.json('metadata_json').nullable();
    t.boolean('is_mock').notNullable().defaultTo(false);
    t.timestamps(true, true);
  });

  // 17. payment_webhook_events (idempotent webhook replay guard)
  await knex.schema.createTable('payment_webhook_events', (t) => {
    t.uuid('id').primary();
    t.string('event_id', 160).notNullable().unique();
    t.string('event_type', 80).notNullable();
    t.string('gateway', 40).notNullable();
    t.string('payload_sha256', 64).notNullable();
    t.timestamp('processed_at').notNullable().defaultTo(knex.fn.now());
  });

  // 18. reviews (one review per completed appointment)
  await knex.schema.createTable('reviews', (t) => {
    t.uuid('id').primary();
    t.uuid('appointment_id').notNullable().unique().references('id').inTable('appointments').onDelete('CASCADE');
    t.uuid('patient_user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('caretaker_id').notNullable().references('id').inTable('caretakers').onDelete('CASCADE');
    t.tinyint('professionalism').notNullable();
    t.tinyint('punctuality').notNullable();
    t.tinyint('care_quality').notNullable();
    t.tinyint('communication').notNullable();
    t.tinyint('overall_experience').notNullable();
    t.decimal('average_score', 3, 2).notNullable();
    t.text('comment').nullable();
    t.boolean('is_hidden').notNullable().defaultTo(false);
    t.uuid('moderated_by').nullable().references('id').inTable('users').onDelete('SET NULL');
    t.timestamps(true, true);
  });

  // 19. notifications
  await knex.schema.createTable('notifications', (t) => {
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('type', 60).notNullable();
    t.string('title', 160).notNullable();
    t.text('body').notNullable();
    t.string('link', 255).nullable();
    t.boolean('is_read').notNullable().defaultTo(false).index();
    t.json('metadata_json').nullable();
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now()).index();
  });

  // 20. messages
  await knex.schema.createTable('messages', (t) => {
    t.uuid('id').primary();
    t.uuid('appointment_id').nullable().references('id').inTable('appointments').onDelete('SET NULL');
    t.uuid('sender_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('recipient_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.text('body').notNullable();
    t.boolean('is_read').notNullable().defaultTo(false);
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    t.index(['sender_id', 'recipient_id']);
  });

  // 21. complaints
  await knex.schema.createTable('complaints', (t) => {
    t.uuid('id').primary();
    t.uuid('reporter_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('target_user_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    t.uuid('appointment_id').nullable().references('id').inTable('appointments').onDelete('SET NULL');
    t.string('subject', 160).notNullable();
    t.text('description').notNullable();
    t.enum('status', ['open', 'investigating', 'resolved', 'dismissed']).notNullable().defaultTo('open').index();
    t.text('admin_notes').nullable();
    t.uuid('resolved_by').nullable().references('id').inTable('users').onDelete('SET NULL');
    t.timestamps(true, true);
  });

  // 22. contact_messages
  await knex.schema.createTable('contact_messages', (t) => {
    t.uuid('id').primary();
    t.string('name', 120).notNullable();
    t.string('email', 190).notNullable();
    t.string('subject', 180).notNullable();
    t.text('message').notNullable();
    t.enum('status', ['new', 'read', 'replied']).notNullable().defaultTo('new');
    t.string('ip_coarse', 64).nullable();
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
  });

  // 23. admin_logs
  await knex.schema.createTable('admin_logs', (t) => {
    t.uuid('id').primary();
    t.uuid('admin_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.string('action', 100).notNullable().index();
    t.string('entity_type', 60).notNullable();
    t.string('entity_id', 80).nullable();
    t.json('details_json').nullable();
    t.string('ip_coarse', 64).nullable();
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now()).index();
  });

  // 24. background_jobs (single-database queue for email, digests, AI calls, expiry)
  await knex.schema.createTable('background_jobs', (t) => {
    t.uuid('id').primary();
    t.string('job_type', 80).notNullable().index();
    t.json('payload_json').notNullable();
    t.enum('status', ['pending', 'processing', 'completed', 'failed']).notNullable().defaultTo('pending').index();
    t.integer('attempts').notNullable().defaultTo(0);
    t.integer('max_attempts').notNullable().defaultTo(3);
    t.timestamp('run_after').notNullable().defaultTo(knex.fn.now()).index();
    t.timestamp('locked_at').nullable();
    t.text('last_error').nullable();
    t.timestamps(true, true);
  });

  // 25. favorites
  await knex.schema.createTable('favorites', (t) => {
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.uuid('caretaker_id').notNullable().references('id').inTable('caretakers').onDelete('CASCADE');
    t.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    t.unique(['user_id', 'caretaker_id']);
  });

  // 26. assistant_usage (enforces Free tier search cap & AI rate tracking per day)
  await knex.schema.createTable('assistant_usage', (t) => {
    t.uuid('id').primary();
    t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    t.date('usage_date').notNullable();
    t.integer('search_count').notNullable().defaultTo(0);
    t.integer('assistant_count').notNullable().defaultTo(0);
    t.timestamps(true, true);
    t.unique(['user_id', 'usage_date']);
  });
}

export async function down(knex) {
  const tables = [
    'assistant_usage',
    'favorites',
    'background_jobs',
    'admin_logs',
    'contact_messages',
    'complaints',
    'messages',
    'notifications',
    'reviews',
    'payment_webhook_events',
    'payments',
    'instant_care_requests',
    'appointments',
    'subscriptions',
    'availability_exceptions',
    'availability',
    'document_verifications',
    'caretaker_documents',
    'care_requirements',
    'caretakers',
    'patients',
    'guardians',
    'auth_events',
    'password_resets',
    'sessions',
    'users',
  ];
  for (const table of tables) {
    await knex.schema.dropTableIfExists(table);
  }
}
