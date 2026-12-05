import { writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "./helpers";

export default async function globalSetup() {
  const { rowCount } = await db.query(`SELECT 1 FROM "User" WHERE username = 'admin'`);
  if (!rowCount) throw new Error("Seed data missing. Run `npm run db:seed` before the e2e tests.");
  // Fresh rate-limit windows and an empty outbox for every run.
  await db.query(`DELETE FROM "RateLimit"`);
  await writeFile(path.resolve("e2e/.outbox.jsonl"), "");
  await db.end();
}
