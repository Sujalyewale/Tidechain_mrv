// migrations/20250925040200_add_missing_project_columns.cjs

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function (knex) {
  // Example: add new columns to 'projects' table
  await knex.schema.alterTable("projects", (table) => {
    table.string("description").defaultTo("");
    table.string("owner").defaultTo("");
    table.decimal("amount").defaultTo(0); // if needed
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function (knex) {
  // Rollback: remove the added columns
  await knex.schema.alterTable("projects", (table) => {
    table.dropColumn("description");
    table.dropColumn("owner");
    table.dropColumn("amount"); // if added above
  });
};
