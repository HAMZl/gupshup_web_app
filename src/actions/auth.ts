"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSession, deleteCurrentSession, deleteOtherSessions } from "@/lib/session";
import { getCurrentUser, requireUserAction } from "@/lib/auth";
import { rateLimit, RateLimitError } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { logger } from "@/lib/logger";
import { appUrl, sendMail } from "@/lib/mailer";
import { consumeToken, issueToken } from "@/lib/tokens";
import {
  changePasswordSchema,
  emailSchema,
  fieldErrors,
  registerSchema,
  resetPasswordSchema,
  signInSchema,
} from "@/lib/validation";
import type { ActionState } from "@/lib/types";

// A real hash to verify against when the account doesn't exist, so response time
// doesn't reveal whether an email/username is registered.
const DUMMY_HASH = hashPassword("not-a-real-password-just-timing");

function limited(e: unknown): ActionState {
  if (e instanceof RateLimitError) return { error: e.message };
  throw e;
}

async function sendVerificationEmail(userId: string, email: string) {
  const token = await issueToken(userId, "EMAIL_VERIFY");
  await sendMail({
    to: email,
    subject: "Verify your GupShup email",
    text: `Welcome to GupShup! Confirm your email address:\n\n${appUrl(`/verify-email?token=${token}`)}\n\nThis link expires in 24 hours.`,
  });
}

export async function register(_: ActionState, formData: FormData): Promise<ActionState> {
  const values = { username: String(formData.get("username") ?? ""), email: String(formData.get("email") ?? "") };
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };
  const { username, email, password } = parsed.data;

  try {
    await rateLimit("register", await clientIp());
  } catch (e) {
    return { ...limited(e), values };
  }

  const existing = await db.user.findFirst({
    where: { OR: [{ username }, { email }] },
    select: { username: true, email: true },
  });
  if (existing) {
    logger.warn("register_conflict", { username });
    return {
      values,
      fieldErrors: {
        username: existing.username === username ? ["That username is taken"] : undefined,
        email: existing.email === email ? ["An account with that email already exists"] : undefined,
      },
    };
  }

  const user = await db.user.create({
    data: { username, email, passwordHash: await hashPassword(password), displayName: username },
  });
  logger.info("register", { userId: user.id });
  await createSession(user.id);
  await sendVerificationEmail(user.id, user.email);
  redirect("/");
}

export async function signIn(_: ActionState, formData: FormData): Promise<ActionState> {
  const values = { identifier: String(formData.get("identifier") ?? "") };
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };
  const { identifier, password } = parsed.data;

  try {
    await rateLimit("signIn", `${await clientIp()}:${identifier}`);
  } catch (e) {
    return { ...limited(e), values };
  }

  const user = await db.user.findFirst({
    where: identifier.includes("@") ? { email: identifier } : { username: identifier },
  });
  const valid = await verifyPassword(user?.passwordHash ?? (await DUMMY_HASH), password);
  if (!user || !valid) {
    logger.warn("signin_failed", { identifier });
    return { error: "Incorrect email/username or password", values };
  }
  if (user.bannedAt) {
    logger.warn("signin_banned", { userId: user.id });
    const why = user.bannedReason ? ` Reason: ${user.bannedReason}` : "";
    return { error: `This account has been suspended for breaking the community guidelines.${why}`, values };
  }
  await createSession(user.id);
  logger.info("signin", { userId: user.id });

  const next = formData.get("next");
  redirect(typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function signOut() {
  await deleteCurrentSession();
  redirect("/signin");
}

export async function changePassword(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUserAction();
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(row.passwordHash, parsed.data.currentPassword))) {
    logger.warn("change_password_wrong_current", { userId: user.id });
    return { fieldErrors: { currentPassword: ["Current password is incorrect"] } };
  }
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.password) },
  });
  await deleteOtherSessions(user.id, user.sessionId);
  logger.info("change_password", { userId: user.id });
  return { ok: true, message: "Password updated. You've been signed out on other devices." };
}

export async function requestPasswordReset(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) {
    return { fieldErrors: { email: ["Enter a valid email"] }, values: { email: String(formData.get("email") ?? "") } };
  }
  try {
    await rateLimit("passwordReset", await clientIp());
  } catch (e) {
    return limited(e);
  }
  const user = await db.user.findUnique({ where: { email: parsed.data } });
  if (user && !user.bannedAt) {
    const token = await issueToken(user.id, "PASSWORD_RESET");
    await sendMail({
      to: user.email,
      subject: "Reset your GupShup password",
      text: `Someone asked to reset your GupShup password. If that was you, use this link:\n\n${appUrl(`/reset-password?token=${token}`)}\n\nIt expires in 1 hour. If it wasn't you, ignore this email.`,
    });
    logger.info("password_reset_requested", { userId: user.id });
  }
  // Same response either way, so this form can't be used to discover accounts.
  return { ok: true, message: "If an account exists for that email, we've sent a reset link." };
}

export async function resetPassword(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const userId = await consumeToken(parsed.data.token, "PASSWORD_RESET");
  if (!userId) return { error: "This reset link is invalid or has expired. Request a new one." };

  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(parsed.data.password) } }),
    db.session.deleteMany({ where: { userId } }),
  ]);
  logger.info("password_reset", { userId });
  redirect("/signin?reset=1");
}

export async function resendVerification(): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in first" };
  if (user.emailVerified) return { ok: true, message: "Your email is already verified." };
  try {
    await rateLimit("passwordReset", `verify:${user.id}`);
  } catch (e) {
    return limited(e);
  }
  await sendVerificationEmail(user.id, user.email);
  return { ok: true, message: "Verification email sent." };
}
