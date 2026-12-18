/**
 * Resets the local database: deletes the file, applies lib/db/schema.sql, seeds
 * the real restaurant content (menu, hours, policies) and creates the owner account.
 *
 *   node scripts/db-reset.mjs
 *
 * Owner credentials: set ADMIN_EMAIL / ADMIN_PASSWORD in the environment, or a
 * random password is generated and written to .data/owner-credentials.txt.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import Database from "better-sqlite3";
import { seedReal } from "./seed-real.mjs";

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), ".data", "agnivaan.db");
const SCHEMA_PATH = path.join(process.cwd(), "lib", "db", "schema.sql");

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
for (const suffix of ["", "-wal", "-shm"]) {
  const p = DB_PATH + suffix;
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

const db = new Database(DB_PATH);
db.pragma("foreign_keys = ON");
db.exec(fs.readFileSync(SCHEMA_PATH, "utf8"));
seedReal(db);

const email = (process.env.ADMIN_EMAIL || "owner@agnivaan.test").toLowerCase();
const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString("base64url") + "!7";
const ownerId = crypto.randomUUID();
db.prepare(
  `INSERT INTO profiles (id, email, full_name, password_hash, phone) VALUES (?, ?, ?, ?, NULL)`
).run(ownerId, email, "Restaurant Owner", hashPassword(password));
db.prepare(`INSERT INTO user_roles (id, user_id, role) VALUES (?, ?, 'owner')`).run(crypto.randomUUID(), ownerId);

fs.writeFileSync(
  path.join(path.dirname(DB_PATH), "owner-credentials.txt"),
  `Agnivaan Grill House — local owner account\nemail: ${email}\npassword: ${password}\n\nChange this password in Admin → Staff after first sign-in.\n`
);

console.log("Database reset:", DB_PATH);
console.log("Owner:", email, "/", password);
db.close();
