/**
 * Applies lib/db/schema.sql to the existing database (idempotent).
 * Useful after pulling schema changes without wiping data:
 *   node scripts/db-sync.mjs
 */
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), ".data", "agnivaan.db");
const SCHEMA = fs.readFileSync(path.join(process.cwd(), "lib", "db", "schema.sql"), "utf8");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);
db.pragma("foreign_keys = ON");
db.exec(SCHEMA);
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all();
console.log(`Schema applied to ${DB_PATH}`);
console.log(`Tables (${tables.length}): ${tables.map((t) => t.name).join(", ")}`);
db.close();
