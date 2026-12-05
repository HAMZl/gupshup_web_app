import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { consumeToken } from "@/lib/tokens";
import { logger } from "@/lib/logger";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const userId = token ? await consumeToken(token, "EMAIL_VERIFY") : null;
  if (!userId) redirect("/verify-email/invalid");
  await db.user.update({ where: { id: userId }, data: { emailVerified: new Date() } });
  logger.info("email_verified", { userId });
  redirect("/settings?verified=1");
}
