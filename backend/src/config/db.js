import knex from "knex";
import dotenv from "dotenv";

dotenv.config();

const db = knex({
  client: "pg",
  connection: process.env.DATABASE_URL || {
    host: "localhost",
    user: "postgres",   // apna postgres username
    password: "Sujal@15", // apna postgres password
    database: "tidechain_db",
  },
});

export default db;
 
