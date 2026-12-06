import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { validateSession } from "./session";
import { isStaff, type Role } from "./permissions";

export type CurrentUser = {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  role: Role;
  emailVerified: boolean;
};

/** Data access layer: the single place the session is read. Cached per request. */
export const getCurrentUser = cache(async (): Promise<(CurrentUser & { sessionId: string }) | null> => {
  const result = await validateSession();
  if (!result || result.user.bannedAt) return null;
  const u = result.user;
  return {
    sessionId: result.sessionId,
    id: u.id,
    username: u.username,
    email: u.email,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    role: u.role,
    emailVerified: u.emailVerified !== null,
  };
});

/** For pages: redirect to sign in when signed out. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  return user;
}

/** For server actions: throw instead of redirecting. */
export async function requireUserAction() {
  const user = await getCurrentUser();
  if (!user) throw new Error("You must be signed in");
  return user;
}

/** For staff pages (moderators and admins). */
export async function requireStaff() {
  const user = await requireUser();
  if (!isStaff(user.role)) redirect("/");
  return user;
}

export async function requireStaffAction() {
  const user = await requireUserAction();
  if (!isStaff(user.role)) throw new Error("Moderators only");
  return user;
}

export class VerificationRequiredError extends Error {
  constructor(action: string) {
    super(`Verify your email address to ${action}.`);
  }
}

/** Posting, commenting, liking and following need a verified email; browsing and reporting don't. */
export async function requireVerifiedAction(action: string) {
  const user = await requireUserAction();
  if (!user.emailVerified) throw new VerificationRequiredError(action);
  return user;
}
