
// backend/migrations/20250929130000_add_txhash_to_credits.js

export async function up(knex) {
  const hasTx = await knex.schema.hasColumn("credits", "tx_hash");
  if (!hasTx) {
    await knex.schema.alterTable("credits", (table) => {
      table.text("tx_hash");
    });
  }
}

export async function down(knex) {
  await knex.schema.alterTable("credits", (table) => {
    table.dropColumn("tx_hash");
  });
}

