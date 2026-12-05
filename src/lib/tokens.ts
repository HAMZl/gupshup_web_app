import "server-only";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";
import type { TokenType } from "@/generated/prisma/client";

const TTL_MS: Record<TokenType, number> = {
  EMAIL_VERIFY: 24 * 60 * 60 * 1000,
  PASSWORD_RESET: 60 * 60 * 1000,
};

/** Issue a single-use token, invalidating earlier unused tokens of the same type. */
export async function issueToken(userId: string, type: TokenType): Promise<string> {
  const token = randomToken();
  await db.$transaction([
    db.authToken.deleteMany({ where: { userId, type, usedAt: null } }),
    db.authToken.create({
      data: { userId, type, tokenHash: sha256(token), expiresAt: new Date(Date.now() + TTL_MS[type]) },
    }),
  ]);
  return token;
}

/** Atomically consume a token. Returns the user id, or null if invalid, used or expired. */
export async function consumeToken(token: string, type: TokenType): Promise<string | null> {
  const tokenHash = sha256(token);
  const { count } = await db.authToken.updateMany({
    where: { tokenHash, type, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  if (count !== 1) return null;
  const row = await db.authToken.findUnique({ where: { tokenHash }, select: { userId: true } });
  return row?.userId ?? null;
}
