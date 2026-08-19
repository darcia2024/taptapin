import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import * as schema from "@/db/schema";

const databaseUrl = process.env.DATABASE_URL ?? "file:./data/go-review.db";

if (databaseUrl.startsWith("file:")) {
  const databasePath = databaseUrl.replace(/^file:/, "");

  if (databasePath && databasePath !== ":memory:") {
    mkdirSync(dirname(databasePath), { recursive: true });
  }
}

/**
 * Database hosted (Turso/libsql remote) wajib pakai token; file lokal tidak.
 * Dipisah begini supaya `npm run dev` tetap jalan tanpa token apa pun.
 */
const authToken = process.env.DATABASE_AUTH_TOKEN;

if (!databaseUrl.startsWith("file:") && !authToken) {
  throw new Error(
    "DATABASE_URL menunjuk ke database remote, tetapi DATABASE_AUTH_TOKEN belum diisi.",
  );
}

const client = createClient({
  url: databaseUrl,
  ...(authToken ? { authToken } : {}),
});

export const db = drizzle(client, { schema });
