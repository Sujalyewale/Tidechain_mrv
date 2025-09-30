
// backend/migrations/20250929120000_add_fraud_exif_to_drone_uploads.js

export async function up(knex) {
  const hasFraud = await knex.schema.hasColumn("drone_uploads", "fraud_flag");
  const hasExifLat = await knex.schema.hasColumn("drone_uploads", "exif_lat");
  const hasExifLon = await knex.schema.hasColumn("drone_uploads", "exif_lon");

  await knex.schema.alterTable("drone_uploads", (table) => {
    if (!hasFraud) table.boolean("fraud_flag").defaultTo(false);
    if (!hasExifLat) table.decimal("exif_lat", 9, 6);
    if (!hasExifLon) table.decimal("exif_lon", 9, 6);
  });
}

export async function down(knex) {
  await knex.schema.alterTable("drone_uploads", (table) => {
    table.dropColumn("fraud_flag");
    table.dropColumn("exif_lat");
    table.dropColumn("exif_lon");
  });
}