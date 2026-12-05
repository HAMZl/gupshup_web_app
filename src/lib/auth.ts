import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { validateSession } from "./session";

export type CurrentUser = {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  role: "USER" | "ADMIN";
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

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
