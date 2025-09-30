export async function up(knex) {
  await knex.schema.createTable("projects", (table) => {
    table.increments("id").primary();
    table.string("name");
    table.jsonb("metadata");
    table.string("metadata_cid");
    table.timestamps(true, true);
  });

  await knex.schema.createTable("snapshots", (table) => {
    table.increments("id").primary();
    table
      .integer("project_id")
      .references("id")
      .inTable("projects")
      .onDelete("CASCADE");
    table.string("ipfs_cid");
    table.string("tx_hash");
    table.string("status").defaultTo("pending");
    table.timestamps(true, true);
  });

  await knex.schema.createTable("verifications", (table) => {
    table.increments("id").primary();
    table
      .integer("snapshot_id")
      .references("id")
      .inTable("snapshots")
      .onDelete("CASCADE");
    table.string("verifier_id");
    table.decimal("tco2e_kg");
    table.string("verification_cid");
    table.string("tx_hash");
    table.timestamps(true, true);
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists("verifications");
  await knex.schema.dropTableIfExists("snapshots");
  await knex.schema.dropTableIfExists("projects");
}
