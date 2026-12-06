import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/lib/password";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const PASSWORD = process.env.SEED_PASSWORD ?? "gupshup123";

const USERS = [
  { username: "admin", displayName: "GupShup Team", bio: "Keeping the gupshup friendly.", role: "ADMIN" as const },
  { username: "ayesha", displayName: "Ayesha", bio: "Chai over coffee, always ☕" },
  { username: "kwame", displayName: "Kwame", bio: "Jollof diplomat. Community moderator.", role: "MODERATOR" as const },
  { username: "mei", displayName: "Mei", bio: "Dumplings, design and bad puns." },
  { username: "diego", displayName: "Diego", bio: "Football on Sundays, tacos every day." },
];

const POSTS: [string, string][] = [
  ["admin", "Welcome to GupShup v2! 🎉 Be kind, share your culture, and keep the banter friendly. Report anything hateful and we'll take a look."],
  ["ayesha", "Hot take: the best conversations happen over a second cup of chai."],
  ["kwame", "Settling the jollof debate once and for all: every country's version is the best when your aunt makes it."],
  ["mei", "Made dumplings with my grandma today. Mine looked like abstract art. Hers looked like a cookbook cover. 🥟"],
  ["diego", "Me: I'll just watch the first half.\nAlso me at 1am: watching post-match analysis in a third language."],
  ["ayesha", "What's a word from your language that doesn't translate well into English? I'll start: 'gupshup' 😄"],
];

async function main() {
  const passwordHash = await hashPassword(PASSWORD);
  const users = new Map<string, string>();
  for (const u of USERS) {
    const user = await db.user.upsert({
      where: { username: u.username },
      update: { role: u.role ?? "USER" },
      create: { ...u, email: `${u.username}@example.com`, passwordHash, emailVerified: new Date() },
    });
    users.set(u.username, user.id);
  }

  if ((await db.post.count()) > 0) {
    console.log("Posts already exist; skipping demo content.");
    return;
  }

  const now = Date.now();
  const postIds: string[] = [];
  for (const [i, [author, content]] of POSTS.entries()) {
    const post = await db.post.create({
      data: { authorId: users.get(author)!, content, createdAt: new Date(now - (POSTS.length - i) * 3600_000) },
    });
    postIds.push(post.id);
  }

  const id = (u: string) => users.get(u)!;
  await db.comment.createMany({
    data: [
      { postId: postIds[5], authorId: id("mei"), content: "撒娇 (sājiāo): acting cute to get your way. No English word does it justice." },
      { postId: postIds[5], authorId: id("diego"), content: "'Sobremesa': the time spent chatting at the table after a meal. Very gupshup-adjacent." },
      { postId: postIds[2], authorId: id("ayesha"), content: "This is the most diplomatic answer I've ever seen 😂" },
    ],
  });
  await db.postLike.createMany({
    data: [
      { userId: id("ayesha"), postId: postIds[0] },
      { userId: id("kwame"), postId: postIds[0] },
      { userId: id("mei"), postId: postIds[2] },
      { userId: id("diego"), postId: postIds[3] },
      { userId: id("kwame"), postId: postIds[5] },
    ],
  });
  await db.follow.createMany({
    data: [
      { followerId: id("ayesha"), followingId: id("mei") },
      { followerId: id("mei"), followingId: id("ayesha") },
      { followerId: id("kwame"), followingId: id("diego") },
    ],
  });
  console.log(`Seeded ${USERS.length} users (password: ${PASSWORD}) and ${POSTS.length} posts.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
