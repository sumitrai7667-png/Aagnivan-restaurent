/**
 * Quick database inspection without a GUI.
 *   npm run db:studio
 */
import path from "node:path";
import Database from "better-sqlite3";

const db = new Database(process.env.DATABASE_PATH || path.join(process.cwd(), ".data", "agnivaan.db"), { readonly: true });

const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
  .all();

console.log("Database:", db.name);
console.log("Tables:", tables.length);
for (const { name } of tables) {
  const { c } = db.prepare(`SELECT COUNT(*) AS c FROM ${name}`).get();
  if (c > 0) console.log(`  ${name.padEnd(26)} ${c}`);
}

console.log("\nRecent orders:");
for (const o of db.prepare("SELECT order_number, customer_name, status, payment_status, total_paise FROM orders ORDER BY placed_at DESC LIMIT 5").all()) {
  console.log(`  ${o.order_number}  ${o.customer_name.padEnd(18)} ${o.status.padEnd(12)} ${o.payment_status.padEnd(10)} â‚¹${(o.total_paise / 100).toFixed(0)}`);
}

const settings = db.prepare("SELECT brand_name, demo_mode, setup_complete FROM restaurant_settings WHERE id = 1").get();
console.log("\nSettings:", settings);
db.close();
