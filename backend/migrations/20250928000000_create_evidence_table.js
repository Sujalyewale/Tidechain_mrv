export async function up(knex) {
  await knex.schema.createTable("evidence", (table) => {
    table.increments("id").primary();
    table
      .integer("project_id")
      .unsigned()
      .references("id")
      .inTable("projects")
      .onDelete("CASCADE");
    table.string("cid").notNullable();
    table.string("file_name").notNullable();
    table.timestamp("created_at").defaultTo(knex.fn.now());
    table.string("tx_hash"); // optional blockchain tx
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists("evidence");
}
