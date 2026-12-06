/** Role rules, shared by server actions (enforcement) and UI (what to show). */
export type Role = "USER" | "MODERATOR" | "ADMIN";

export const ROLE_LABEL: Record<Role, string> = { USER: "Member", MODERATOR: "Moderator", ADMIN: "Admin" };

/** Moderators and admins can review reports and remove content. */
export function isStaff(role: Role): boolean {
  return role === "MODERATOR" || role === "ADMIN";
}

/** Moderators can ban members; admins can also ban moderators. Nobody can ban an admin or themselves. */
export function canBan(actor: { id: string; role: Role }, target: { id: string; role: Role }): boolean {
  if (actor.id === target.id || target.role === "ADMIN") return false;
  if (target.role === "MODERATOR") return actor.role === "ADMIN";
  return isStaff(actor.role);
}

/** Only admins manage the team, and they can't change their own role (so the last admin can't lock themselves out). */
export function canSetRole(actor: { id: string; role: Role }, targetId: string): boolean {
  return actor.role === "ADMIN" && actor.id !== targetId;
}
