import "server-only";
import path from "node:path";
import fs from "node:fs";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

export type DB = NodePgDatabase<typeof schema>;

const g = globalThis as unknown as { __crewvoDb?: Promise<DB> };

async function connect(): Promise<DB> {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    // Hosted Postgres (Supabase, Neon, RDS) requires TLS; a local server usually does not.
    const local = /@(localhost|127\.0\.0\.1|postgres)(:|\/)/.test(url) || url.includes("sslmode=disable");
    const pool = new Pool({ connectionString: url, max: 10, ssl: local ? undefined : { rejectUnauthorized: false } });
    const db = drizzle(pool, { schema });
    await migrate(db, { migrationsFolder });
    return db;
  }
  // Embedded Postgres (PGlite) for local development and single-node self-hosting.
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = path.join(process.cwd(), ".data", "pglite");
  fs.mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });
  return db as unknown as DB;
}

export function getDb(): Promise<DB> {
  if (!g.__crewvoDb) {
    g.__crewvoDb = connect().catch((err) => {
      g.__crewvoDb = undefined;
      throw err;
    });
  }
  return g.__crewvoDb;
}

export { schema };
