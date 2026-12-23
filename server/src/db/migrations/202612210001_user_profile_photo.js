/**
 * Adds profile_photo_path to users so Patients, Caretakers, and Admins all have real uploaded avatars.
 */
export async function up(knex) {
  const hasCol = await knex.schema.hasColumn('users', 'profile_photo_path');
  if (!hasCol) {
    await knex.schema.alterTable('users', (t) => {
      t.string('profile_photo_path', 255).nullable().after('phone');
    });
  }
}

export async function down(knex) {
  const hasCol = await knex.schema.hasColumn('users', 'profile_photo_path');
  if (hasCol) {
    await knex.schema.alterTable('users', (t) => {
      t.dropColumn('profile_photo_path');
    });
  }
}
