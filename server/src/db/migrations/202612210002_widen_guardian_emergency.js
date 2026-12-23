export async function up(knex) {
  await knex.schema.alterTable('guardians', (t) => {
    t.string('emergency_phone', 120).nullable().alter();
  });
}

export async function down(knex) {
  await knex.schema.alterTable('guardians', (t) => {
    t.string('emergency_phone', 25).nullable().alter();
  });
}
