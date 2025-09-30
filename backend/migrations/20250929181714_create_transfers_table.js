export function up(knex) {
  return knex.schema.createTable("transfers", (table) => {
    table.increments("id").primary();
    table.string("from").notNullable();
    table.string("to").notNullable();
    table.decimal("amount", 18, 8).notNullable();
    table.string("tx_hash").notNullable();
    table.timestamp("created_at").defaultTo(knex.fn.now());
  });
}

export function down(knex) {
  return knex.schema.dropTableIfExists("transfers");
}
