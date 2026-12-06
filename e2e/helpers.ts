import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import "dotenv/config";
import { hash } from "@node-rs/argon2";
import { expect, type Page } from "@playwright/test";
import { Pool } from "pg";

export const db = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });

export const SEED_PASSWORD = "gupshup123";
export const PASSWORD = "password123";

/** A unique, valid username (max 20 chars). */
export function uniqueName(prefix = "e2e") {
  return `${prefix}${Date.now().toString(36)}${randomBytes(2).toString("hex")}`.slice(0, 20);
}

/** Create a user directly in the database, so tests don't depend on each other or hit sign-up rate limits. */
export async function createUser(
  opts: { verified?: boolean; displayName?: string; role?: "USER" | "MODERATOR" | "ADMIN" } = {},
) {
  const username = uniqueName();
  const id = `e2e_${randomBytes(8).toString("hex")}`;
  await db.query(
    `INSERT INTO "User" (id, username, email, "passwordHash", "displayName", "emailVerified", role)
     VALUES ($1, $2, $3, $4, $5, $6, $7::"Role")`,
    [
      id,
      username,
      `${username}@example.com`,
      await hash(PASSWORD),
      opts.displayName ?? username,
      opts.verified === false ? null : new Date(),
      opts.role ?? "USER",
    ],
  );
  return { id, username, email: `${username}@example.com`, password: PASSWORD };
}

/** Insert a post directly, returning its id. */
export async function insertPost(authorId: string, content: string) {
  const id = `e2e_${randomBytes(8).toString("hex")}`;
  await db.query(`INSERT INTO "Post" (id, "authorId", content) VALUES ($1, $2, $3)`, [id, authorId, content]);
  return id;
}

export async function signIn(page: Page, identifier: string, password = PASSWORD) {
  await page.goto("/signin");
  await page.getByLabel("Email or username").fill(identifier);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/");
}

export async function createPost(page: Page, content: string) {
  await page.goto("/");
  await page.getByLabel("What's on your mind?").fill(content);
  await page.getByRole("button", { name: "Post", exact: true }).click();
  const post = page.locator("article", { hasText: content });
  await expect(post).toBeVisible();
  return post;
}

/** The newest link to `pathname` emailed to `to`, as a path on the test server. */
export async function emailLink(to: string, pathname: string): Promise<string> {
  const outbox = path.resolve("e2e/.outbox.jsonl");
  let link: string | undefined;
  await expect
    .poll(async () => {
      const mails = (await readFile(outbox, "utf8"))
        .split("\n")
        .filter(Boolean)
        .map((l) => JSON.parse(l) as { to: string; text: string });
      const match = mails.filter((m) => m.to === to).at(-1)?.text.match(/https?:\/\/\S+/);
      link = match?.[0];
      return link?.includes(pathname) ?? false;
    })
    .toBe(true);
  const url = new URL(link!);
  return url.pathname + url.search;
}
