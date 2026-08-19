import { defineConfig } from "drizzle-kit";

const url = process.env.DATABASE_URL ?? "file:./data/go-review.db";
const authToken = process.env.DATABASE_AUTH_TOKEN;

/**
 * Database remote (Turso) butuh dialect "turso" beserta token; file lokal cukup
 * "sqlite" tanpa kredensial apa pun. Berkas migrasi yang dipakai sama saja.
 */
export default authToken
  ? defineConfig({
      schema: "./db/schema.ts",
      out: "./db/migrations",
      dialect: "turso",
      dbCredentials: { url, authToken },
    })
  : defineConfig({
      schema: "./db/schema.ts",
      out: "./db/migrations",
      dialect: "sqlite",
      dbCredentials: { url },
    });
