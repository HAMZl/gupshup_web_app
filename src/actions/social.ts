"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUserAction, requireVerifiedAction } from "@/lib/auth";
import { notify, unnotify } from "@/lib/notify";
import { Prisma } from "@/generated/prisma/client";

type LikeResult = { liked: boolean; count: number };

function isUniqueViolation(e: unknown) {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

/** Set (not toggle) the like state, so retries and double clicks are idempotent. */
export async function setPostLike(postId: string, like: boolean): Promise<LikeResult> {
  const user = await requireVerifiedAction("like posts");
  const post = await db.post.findUniqueOrThrow({ where: { id: postId }, select: { authorId: true } });
  const n = { type: "POST_LIKE" as const, recipientId: post.authorId, actorId: user.id, postId };
  if (like) {
    try {
      await db.postLike.create({ data: { userId: user.id, postId } });
      await notify(n);
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  } else {
    await db.postLike.deleteMany({ where: { userId: user.id, postId } });
    await unnotify(n);
  }
  const count = await db.postLike.count({ where: { postId } });
  return { liked: like, count };
}

export async function setCommentLike(commentId: string, like: boolean): Promise<LikeResult> {
  const user = await requireVerifiedAction("like comments");
  const comment = await db.comment.findUniqueOrThrow({
    where: { id: commentId },
    select: { authorId: true, postId: true },
  });
  const n = {
    type: "COMMENT_LIKE" as const,
    recipientId: comment.authorId,
    actorId: user.id,
    postId: comment.postId,
    commentId,
  };
  if (like) {
    try {
      await db.commentLike.create({ data: { userId: user.id, commentId } });
      await notify(n);
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  } else {
    await db.commentLike.deleteMany({ where: { userId: user.id, commentId } });
    await unnotify(n);
  }
  const count = await db.commentLike.count({ where: { commentId } });
  return { liked: like, count };
}

export async function setFollow(targetId: string, follow: boolean): Promise<{ following: boolean; followers: number }> {
  const user = await requireVerifiedAction("follow people");
  if (targetId === user.id) throw new Error("You can't follow yourself");
  const target = await db.user.findUniqueOrThrow({ where: { id: targetId }, select: { username: true } });
  const n = { type: "FOLLOW" as const, recipientId: targetId, actorId: user.id };
  if (follow) {
    try {
      await db.follow.create({ data: { followerId: user.id, followingId: targetId } });
      await notify(n);
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  } else {
    await db.follow.deleteMany({ where: { followerId: user.id, followingId: targetId } });
    await unnotify(n);
  }
  revalidatePath(`/u/${target.username}`);
  const followers = await db.follow.count({ where: { followingId: targetId } });
  return { following: follow, followers };
}

export async function markAllNotificationsRead() {
  const user = await requireUserAction();
  await db.notification.updateMany({ where: { recipientId: user.id, read: false }, data: { read: true } });
  revalidatePath("/notifications");
}
