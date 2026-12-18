import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

export type Row = Record<string, any>;

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), ".data", "agnivaan.db");
const SCHEMA_PATH = path.join(process.cwd(), "lib", "db", "schema.sql");

declare global {
  // eslint-disable-next-line no-var
  var __agnivaanDb: Database.Database | undefined;
}

function open(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  const schema = fs.readFileSync(SCHEMA_PATH, "utf8");
  db.exec(schema);
  return db;
}

export function db(): Database.Database {
  if (!globalThis.__agnivaanDb) globalThis.__agnivaanDb = open();
  return globalThis.__agnivaanDb;
}

export function all<T = Row>(sql: string, params: unknown[] = []): T[] {
  return db().prepare(sql).all(...(params as any[])) as T[];
}

export function get<T = Row>(sql: string, params: unknown[] = []): T | undefined {
  return db().prepare(sql).get(...(params as any[])) as T | undefined;
}

export function run(sql: string, params: unknown[] = []) {
  return db().prepare(sql).run(...(params as any[]));
}

/**
 * Runs `fn` inside a write-locked transaction (BEGIN IMMEDIATE). Used for every
 * operation where two concurrent requests must not both succeed (order pricing,
 * coupon redemption, reservation capacity, payment capture).
 */
export function tx<T>(fn: () => T): T {
  const database = db();
  const wrapped = database.transaction(fn);
  return wrapped.immediate();
}

export function nowIso(): string {
  return new Date().toISOString().replace("T", " ").slice(0, 19);
}

export function newId(): string {
  return crypto.randomUUID();
}
