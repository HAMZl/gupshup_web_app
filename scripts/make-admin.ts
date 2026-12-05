import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const username = process.argv[2]?.toLowerCase();
if (!username) {
  console.error("Usage: npm run make-admin -- <username>");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
db.user
  .update({ where: { username }, data: { role: "ADMIN" } })
  .then(() => console.log(`@${username} is now an admin.`))
  .catch(() => {
    console.error(`No user called @${username}.`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
