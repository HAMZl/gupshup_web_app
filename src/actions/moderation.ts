"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { z } from "zod";
import { requireStaffAction, requireUserAction } from "@/lib/auth";
import { canBan, canSetRole, ROLE_LABEL } from "@/lib/permissions";
import { rateLimit, RateLimitError } from "@/lib/rate-limit";
import { fieldErrors, reportSchema } from "@/lib/validation";
import { logger } from "@/lib/logger";
import type { ActionState } from "@/lib/types";

export async function reportContent(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUserAction();
  const details = String(formData.get("details") ?? "").trim();
  const parsed = reportSchema.safeParse({
    target: formData.get("target"),
    targetId: formData.get("targetId"),
    reason: [formData.get("reason"), details].filter(Boolean).join(": "),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { target, targetId, reason } = parsed.data;

  try {
    await rateLimit("report", user.id);
  } catch (e) {
    if (e instanceof RateLimitError) return { error: e.message };
    throw e;
  }

  const exists =
    target === "POST"
      ? await db.post.count({ where: { id: targetId } })
      : target === "COMMENT"
        ? await db.comment.count({ where: { id: targetId } })
        : await db.user.count({ where: { id: targetId } });
  if (!exists) return { error: "That content no longer exists" };

  await db.report.create({
    data: {
      target,
      reason,
      reporterId: user.id,
      postId: target === "POST" ? targetId : null,
      commentId: target === "COMMENT" ? targetId : null,
      userId: target === "USER" ? targetId : null,
    },
  });
  logger.info("report_created", { userId: user.id, target, targetId });
  return { ok: true, message: "Thanks. Our moderators will review this." };
}

export async function dismissReport(reportId: string) {
  const staff = await requireStaffAction();
  await db.report.update({
    where: { id: reportId },
    data: { status: "DISMISSED", resolvedById: staff.id, resolvedAt: new Date() },
  });
  logger.info("report_dismissed", { staffId: staff.id, reportId });
  revalidatePath("/admin");
}

/** Remove the reported post or comment and close the report. */
export async function removeReportedContent(reportId: string) {
  const staff = await requireStaffAction();
  const report = await db.report.findUniqueOrThrow({ where: { id: reportId } });
  if (report.target === "USER") throw new Error("Use banUser for user reports");
  await db.report.update({
    where: { id: reportId },
    data: { status: "ACTIONED", resolvedById: staff.id, resolvedAt: new Date() },
  });
  // Deleting the content cascades to its remaining reports.
  if (report.postId) await db.post.delete({ where: { id: report.postId } }).catch(() => {});
  if (report.commentId) await db.comment.delete({ where: { id: report.commentId } }).catch(() => {});
  logger.warn("content_removed", { staffId: staff.id, reportId, target: report.target });
  revalidatePath("/admin");
}

const banReasonSchema = z
  .string()
  .trim()
  .min(3, "Give a short reason; the user will see it")
  .max(300, "Keep the reason under 300 characters");

/** Ban a user with a reason they'll see at sign-in. Signs them out everywhere and closes reports about them. */
export async function banUser(userId: string, reason: string): Promise<ActionState> {
  const staff = await requireStaffAction();
  const parsed = banReasonSchema.safeParse(reason);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target) return { error: "That user no longer exists" };
  if (!canBan(staff, target)) return { error: "You don't have permission to ban this user" };

  const now = new Date();
  await db.$transaction([
    db.user.update({
      where: { id: userId },
      data: { bannedAt: now, bannedReason: parsed.data, bannedById: staff.id },
    }),
    db.session.deleteMany({ where: { userId } }),
    db.report.updateMany({
      where: { userId, status: "OPEN" },
      data: { status: "ACTIONED", resolvedById: staff.id, resolvedAt: now },
    }),
  ]);
  logger.warn("user_banned", { staffId: staff.id, userId, reason: parsed.data });
  revalidatePath("/admin");
  revalidatePath(`/u/${target.username}`);
  return { ok: true, message: `@${target.username} has been banned.` };
}

export async function unbanUser(userId: string) {
  const staff = await requireStaffAction();
  await db.user.update({ where: { id: userId }, data: { bannedAt: null, bannedReason: null, bannedById: null } });
  logger.info("user_unbanned", { staffId: staff.id, userId });
  revalidatePath("/admin");
}

const setRoleSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, "Enter a username"),
  role: z.enum(["USER", "MODERATOR", "ADMIN"]),
});

/** Admins appoint or remove moderators and admins. */
export async function setRole(_: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireStaffAction();
  const parsed = setRoleSchema.safeParse({
    username: String(formData.get("username") ?? "").replace(/^@/, ""),
    role: formData.get("role"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const target = await db.user.findUnique({ where: { username: parsed.data.username } });
  if (!target) return { fieldErrors: { username: [`No user called @${parsed.data.username}`] } };
  if (!canSetRole(actor, target.id)) {
    return { error: actor.id === target.id ? "You can't change your own role" : "Only admins can manage the team" };
  }
  if (target.bannedAt && parsed.data.role !== "USER") return { error: "Unban this user before giving them a role" };

  await db.user.update({ where: { id: target.id }, data: { role: parsed.data.role } });
  logger.warn("role_changed", { adminId: actor.id, userId: target.id, role: parsed.data.role });
  revalidatePath("/admin");
  const label = parsed.data.role === "USER" ? "a regular member" : `a ${ROLE_LABEL[parsed.data.role].toLowerCase()}`;
  return { ok: true, message: `@${target.username} is now ${label}.` };
}
