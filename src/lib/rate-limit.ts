import "server-only";
import { db } from "./db";
import { logger } from "./logger";

export const LIMITS = {
  signIn: { limit: 10, windowSec: 15 * 60 },
  register: { limit: 5, windowSec: 60 * 60 },
  passwordReset: { limit: 5, windowSec: 60 * 60 },
  post: { limit: 10, windowSec: 10 * 60 },
  comment: { limit: 30, windowSec: 10 * 60 },
  report: { limit: 10, windowSec: 60 * 60 },
} as const;

export type LimitName = keyof typeof LIMITS;

export class RateLimitError extends Error {
  constructor(public retryAfterSec: number) {
    const mins = Math.ceil(retryAfterSec / 60);
    super(`You're doing that too often. Try again in ${mins} minute${mins === 1 ? "" : "s"}.`);
  }
}

/**
 * Fixed-window counter stored in Postgres, so limits hold across serverless instances.
 * A single atomic upsert increments the counter, or resets it when the window has passed.
 */
export async function rateLimit(name: LimitName, subject: string): Promise<void> {
  const { limit, windowSec } = LIMITS[name];
  const key = `${name}:${subject}`;
  const rows = await db.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSec}))
    ON CONFLICT ("key") DO UPDATE SET
      "count"   = CASE WHEN "RateLimit"."resetAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < now() THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;
  const { count, resetAt } = rows[0];
  if (count > limit) {
    logger.warn("rate_limited", { name, subject });
    throw new RateLimitError(Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 1000)));
  }
}
