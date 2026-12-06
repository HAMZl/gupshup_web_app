import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

/** Bootstrap the moderation team from a terminal, e.g. to appoint the first admin. */
const [username, roleArg = "admin"] = process.argv.slice(2).map((a) => a.toLowerCase());
const ROLES = { admin: "ADMIN", moderator: "MODERATOR", user: "USER" } as const;
const role = ROLES[roleArg as keyof typeof ROLES];
if (!username || !role) {
  console.error("Usage: npm run set-role -- <username> [admin|moderator|user]");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
db.user
  .update({ where: { username: username.replace(/^@/, "") }, data: { role } })
  .then(() => console.log(`@${username} is now ${role.toLowerCase()}.`))
  .catch(() => {
    console.error(`No user called @${username}.`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
