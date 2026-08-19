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

const client = createClient({
  url: databaseUrl,
});

export const db = drizzle(client, { schema });
