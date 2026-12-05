"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser, requireUserAction } from "@/lib/auth";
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

async function requireAdminAction() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") throw new Error("Admins only");
  return user;
}

export async function dismissReport(reportId: string) {
  const admin = await requireAdminAction();
  await db.report.update({
    where: { id: reportId },
    data: { status: "DISMISSED", resolvedById: admin.id, resolvedAt: new Date() },
  });
  logger.info("report_dismissed", { adminId: admin.id, reportId });
  revalidatePath("/admin");
}

/** Remove the reported post/comment (or ban the reported user) and close all open reports on it. */
export async function actionReport(reportId: string) {
  const admin = await requireAdminAction();
  const report = await db.report.findUniqueOrThrow({ where: { id: reportId } });
  const resolve = { status: "ACTIONED" as const, resolvedById: admin.id, resolvedAt: new Date() };

  if (report.target === "USER" && report.userId) {
    await banUserById(report.userId, admin.id);
    await db.report.updateMany({ where: { userId: report.userId, status: "OPEN" }, data: resolve });
  } else {
    await db.report.update({ where: { id: reportId }, data: resolve });
    // Deleting the content cascades to its remaining reports.
    if (report.postId) await db.post.delete({ where: { id: report.postId } }).catch(() => {});
    if (report.commentId) await db.comment.delete({ where: { id: report.commentId } }).catch(() => {});
  }
  logger.warn("report_actioned", { adminId: admin.id, reportId, target: report.target });
  revalidatePath("/admin");
}

async function banUserById(userId: string, adminId: string) {
  const target = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (target.role === "ADMIN") throw new Error("Admins can't be banned");
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { bannedAt: new Date() } }),
    db.session.deleteMany({ where: { userId } }),
  ]);
  logger.warn("user_banned", { adminId, userId });
}

export async function banUser(userId: string) {
  const admin = await requireAdminAction();
  await banUserById(userId, admin.id);
  revalidatePath("/admin");
}

export async function unbanUser(userId: string) {
  const admin = await requireAdminAction();
  await db.user.update({ where: { id: userId }, data: { bannedAt: null } });
  logger.info("user_unbanned", { adminId: admin.id, userId });
  revalidatePath("/admin");
}
