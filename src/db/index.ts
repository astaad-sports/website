import "server-only";

import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool, type PoolConfig } from "pg";

import { cloudflare } from "@/lib/cloudflare";

import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

function createDb(config: PoolConfig): Database {
  if (!config.connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and add your Neon connection string."
    );
  }
  return drizzle({ client: new Pool(config), schema });
}

// On Cloudflare a connection belongs to the request that opened it, and using
// it from another one fails, so each request gets a pool of its own, dropped
// with the request. Opening one is quick: Hyperdrive keeps the real
// connections to Neon open. A Worker may hold six connections at a time.
const requestDbs = new WeakMap<object, Database>();
const MAX_PER_REQUEST = 5;

// Everywhere else, one pool per server. The global survives dev hot reloads,
// which would otherwise open a new pool on every edit.
const globalForDb = globalThis as typeof globalThis & { astaadDb?: Database };

/** The Drizzle client. Created on first use so builds and static pages never need DATABASE_URL. */
export function getDb(): Database {
  const worker = cloudflare();
  if (!worker) {
    globalForDb.astaadDb ??= createDb({ connectionString: process.env.DATABASE_URL });
    return globalForDb.astaadDb;
  }
  let db = requestDbs.get(worker.ctx);
  if (!db) {
    const connectionString = worker.env.HYPERDRIVE?.connectionString ?? process.env.DATABASE_URL;
    db = createDb({ connectionString, max: MAX_PER_REQUEST });
    requestDbs.set(worker.ctx, db);
  }
  return db;
}

export { schema };
