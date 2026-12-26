import "server-only";

import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool, type PoolConfig } from "pg";

import { cloudflare } from "@/lib/cloudflare";

import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

function createDb(config: PoolConfig): Database {
  if (!config.connectionString) {
    throw new Error(
      "No database is set. Locally, copy .env.example to .env.local and add your Neon connection string; on Cloudflare, add the HYPERDRIVE binding."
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
// Left alone, pg waits for a connection for ever.
const CONNECT_WITHIN_MS = 10_000;

// Everywhere else, one pool per server. The global survives dev hot reloads,
// which would otherwise open a new pool on every edit.
const globalForDb = globalThis as typeof globalThis & { astaadDb?: Database };

/**
 * Whether there is a database to read. Without one, local development and
 * builds show the built-in sample products. A Worker never does: there, a
 * missing database is an error, not a shop full of samples.
 */
export function hasDatabase(): boolean {
  return cloudflare() !== null || Boolean(process.env.DATABASE_URL);
}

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
    db = createDb({ connectionString, max: MAX_PER_REQUEST, connectionTimeoutMillis: CONNECT_WITHIN_MS });
    requestDbs.set(worker.ctx, db);
  }
  return db;
}

export { schema };
