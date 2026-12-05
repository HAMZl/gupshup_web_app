import "server-only";
import { db } from "./db";
import type { NotificationType } from "@/generated/prisma/client";

type Notify = {
  type: NotificationType;
  recipientId: string;
  actorId: string;
  postId?: string;
  commentId?: string;
};

/** Create a notification, skipping self-notifications. */
export async function notify(n: Notify) {
  if (n.recipientId === n.actorId) return;
  await db.notification.create({ data: n });
}

/** Remove a notification when its cause is undone (unlike, unfollow). */
export async function unnotify(n: Notify) {
  await db.notification.deleteMany({
    where: {
      type: n.type,
      recipientId: n.recipientId,
      actorId: n.actorId,
      postId: n.postId ?? null,
      commentId: n.commentId ?? null,
    },
  });
}
