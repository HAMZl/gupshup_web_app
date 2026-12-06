"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUserAction, requireVerifiedAction, VerificationRequiredError } from "@/lib/auth";
import { isStaff } from "@/lib/permissions";
import { rateLimit, RateLimitError } from "@/lib/rate-limit";
import { optionalFile, saveImage, UploadError } from "@/lib/storage";
import { commentSchema, fieldErrors, postSchema } from "@/lib/validation";
import { logger } from "@/lib/logger";
import { notify } from "@/lib/notify";
import { COMMENT_MAX, POST_MAX } from "@/lib/limits";
import type { ActionState } from "@/lib/types";

/** Run a verified-only action, turning a missing verification into a form error. */
async function verifiedOrError(action: string) {
  try {
    return { user: await requireVerifiedAction(action) };
  } catch (e) {
    if (e instanceof VerificationRequiredError) return { error: e.message };
    throw e;
  }
}

export async function createPost(_: ActionState, formData: FormData): Promise<ActionState> {
  const { user, error } = await verifiedOrError("post");
  if (!user) return { error };
  const parsed = postSchema.safeParse({
    content: formData.get("content") ?? "",
    imageAlt: formData.get("imageAlt") || undefined,
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const image = optionalFile(formData.get("image"));
  if (!parsed.data.content && !image) return { fieldErrors: { content: ["Write something or add an image"] } };

  try {
    await rateLimit("post", user.id);
    const imageUrl = image ? await saveImage(image, "posts") : null;
    const post = await db.post.create({
      data: {
        authorId: user.id,
        content: parsed.data.content,
        imageUrl,
        imageAlt: imageUrl ? parsed.data.imageAlt || null : null,
      },
    });
    logger.info("post_created", { userId: user.id, postId: post.id });
  } catch (e) {
    if (e instanceof RateLimitError || e instanceof UploadError) return { error: e.message };
    throw e;
  }
  revalidatePath("/");
  return { ok: true };
}

export async function editPost(postId: string, content: string): Promise<ActionState> {
  const user = await requireUserAction();
  const post = await db.post.findUnique({ where: { id: postId } });
  if (!post || post.authorId !== user.id) return { error: "You can only edit your own posts" };
  const parsed = postSchema.shape.content.safeParse(content);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? `Max ${POST_MAX} characters` };
  if (!parsed.data && !post.imageUrl) return { error: "A post can't be empty" };
  await db.post.update({ where: { id: postId }, data: { content: parsed.data, editedAt: new Date() } });
  logger.info("post_edited", { userId: user.id, postId });
  revalidatePath(`/post/${postId}`);
  return { ok: true };
}

export async function deletePost(postId: string, redirectTo?: string): Promise<ActionState> {
  const user = await requireUserAction();
  const post = await db.post.findUnique({ where: { id: postId } });
  if (!post || (post.authorId !== user.id && !isStaff(user.role))) {
    return { error: "You can only delete your own posts" };
  }
  await db.post.delete({ where: { id: postId } });
  logger.info("post_deleted", { userId: user.id, postId, byAdmin: post.authorId !== user.id });
  revalidatePath("/");
  if (redirectTo) redirect(redirectTo);
  return { ok: true };
}

export async function createComment(_: ActionState, formData: FormData): Promise<ActionState> {
  const { user, error } = await verifiedOrError("comment");
  if (!user) return { error };
  const parsed = commentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const post = await db.post.findUnique({ where: { id: parsed.data.postId }, select: { id: true, authorId: true } });
  if (!post) return { error: "This post no longer exists" };

  try {
    await rateLimit("comment", user.id);
  } catch (e) {
    if (e instanceof RateLimitError) return { error: e.message };
    throw e;
  }
  const comment = await db.comment.create({
    data: { postId: post.id, authorId: user.id, content: parsed.data.content },
  });
  await notify({ type: "COMMENT", recipientId: post.authorId, actorId: user.id, postId: post.id, commentId: comment.id });
  logger.info("comment_created", { userId: user.id, commentId: comment.id });
  revalidatePath(`/post/${post.id}`);
  return { ok: true };
}

export async function editComment(commentId: string, content: string): Promise<ActionState> {
  const user = await requireUserAction();
  const comment = await db.comment.findUnique({ where: { id: commentId } });
  if (!comment || comment.authorId !== user.id) return { error: "You can only edit your own comments" };
  const parsed = commentSchema.shape.content.safeParse(content);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? `Max ${COMMENT_MAX} characters` };
  await db.comment.update({ where: { id: commentId }, data: { content: parsed.data, editedAt: new Date() } });
  revalidatePath(`/post/${comment.postId}`);
  return { ok: true };
}

export async function deleteComment(commentId: string): Promise<ActionState> {
  const user = await requireUserAction();
  const comment = await db.comment.findUnique({ where: { id: commentId } });
  if (!comment || (comment.authorId !== user.id && !isStaff(user.role))) {
    return { error: "You can only delete your own comments" };
  }
  await db.comment.delete({ where: { id: commentId } });
  logger.info("comment_deleted", { userId: user.id, commentId, byAdmin: comment.authorId !== user.id });
  revalidatePath(`/post/${comment.postId}`);
  return { ok: true };
}
