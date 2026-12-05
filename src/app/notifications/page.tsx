import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Avatar, displayName } from "@/components/Avatar";
import { RelativeTime } from "@/components/RelativeTime";
import { MarkRead } from "@/components/MarkRead";
import type { NotificationType } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Notifications" };

const TEXT: Record<NotificationType, string> = {
  POST_LIKE: "liked your post",
  COMMENT_LIKE: "liked your comment",
  COMMENT: "commented on your post",
  FOLLOW: "started following you",
};

export default async function NotificationsPage() {
  const user = await requireUser();
  const notifications = await db.notification.findMany({
    where: { recipientId: user.id, actor: { bannedAt: null } },
    include: {
      actor: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      post: { select: { id: true, content: true } },
      comment: { select: { content: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const hasUnread = notifications.some((n) => !n.read);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Notifications</h1>
      <MarkRead hasUnread={hasUnread} />
      {notifications.length === 0 ? (
        <p className="card p-8 text-center text-muted">
          Nothing yet. When people like, comment on, or follow you, you&apos;ll see it here.
        </p>
      ) : (
        <ul className="card divide-y divide-border">
          {notifications.map((n) => {
            const href = n.type === "FOLLOW" || !n.post ? `/u/${n.actor.username}` : `/post/${n.post.id}`;
            const snippet = n.comment?.content ?? n.post?.content;
            return (
              <li key={n.id} className={n.read ? "" : "bg-brand-soft"}>
                <Link href={href} className="flex gap-3 px-4 py-3 hover:bg-surface-2">
                  <Avatar user={n.actor} size="sm" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p>
                      <span className="font-semibold">{displayName(n.actor)}</span> {TEXT[n.type]}
                      <span className="text-muted">
                        {" "}
                        · <RelativeTime date={n.createdAt.toISOString()} />
                      </span>
                      {!n.read && <span className="sr-only"> (new)</span>}
                    </p>
                    {snippet && n.type !== "FOLLOW" && <p className="mt-0.5 truncate text-muted">{snippet}</p>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
