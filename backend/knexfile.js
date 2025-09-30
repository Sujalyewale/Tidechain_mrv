import dotenv from "dotenv";
dotenv.config();

export default {
  development: {
    client: "pg",
    connection: process.env.DATABASE_URL || {
      host: "127.0.0.1",
      user: "postgres",
      password: "Sujal@15",   // ← ये वो password डाल जो तूने postgres install करते समय set किया था
      database: "tidechain_db"
    },
    migrations: {
      directory: "./migrations"
    },
    seeds: {
      directory: "./seeds"
    }
  }
};
