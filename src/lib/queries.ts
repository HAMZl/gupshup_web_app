import "server-only";
import { db } from "./db";
import { PAGE_SIZE } from "./limits";
import type { Prisma } from "@/generated/prisma/client";
import type { CommentView, FeedPage, PostView } from "./types";

const authorSelect = { id: true, username: true, displayName: true, avatarUrl: true } as const;

function postInclude(viewerId: string) {
  return {
    author: { select: authorSelect },
    _count: { select: { likes: true, comments: true } },
    likes: { where: { userId: viewerId }, select: { userId: true } },
  } satisfies Prisma.PostInclude;
}

type PostRow = Prisma.PostGetPayload<{ include: ReturnType<typeof postInclude> }>;

function toPostView(p: PostRow, viewerId: string): PostView {
  return {
    id: p.id,
    content: p.content,
    imageUrl: p.imageUrl,
    imageAlt: p.imageAlt,
    createdAt: p.createdAt.toISOString(),
    editedAt: p.editedAt?.toISOString() ?? null,
    author: p.author,
    likeCount: p._count.likes,
    commentCount: p._count.comments,
    likedByMe: p.likes.length > 0,
    isMine: p.authorId === viewerId,
  };
}

export type FeedKind = { kind: "everyone" } | { kind: "following" } | { kind: "user"; userId: string };

/** Cursor pagination over (createdAt desc, id desc); the cursor is the last post's id. */
export async function getFeed(viewerId: string, feed: FeedKind, cursor?: string | null): Promise<FeedPage> {
  const where: Prisma.PostWhereInput =
    feed.kind === "following"
      ? { author: { followers: { some: { followerId: viewerId } } } }
      : feed.kind === "user"
        ? { authorId: feed.userId }
        : {};
  where.author = { ...(where.author as object), bannedAt: null };

  const rows = await db.post.findMany({
    where,
    include: postInclude(viewerId),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
  const hasMore = rows.length > PAGE_SIZE;
  const page = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
  return {
    posts: page.map((p) => toPostView(p, viewerId)),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  };
}

export async function getPost(viewerId: string, id: string): Promise<PostView | null> {
  const p = await db.post.findFirst({
    where: { id, author: { bannedAt: null } },
    include: postInclude(viewerId),
  });
  return p ? toPostView(p, viewerId) : null;
}

export async function getComments(viewerId: string, postId: string): Promise<CommentView[]> {
  const rows = await db.comment.findMany({
    where: { postId, author: { bannedAt: null } },
    include: {
      author: { select: authorSelect },
      _count: { select: { likes: true } },
      likes: { where: { userId: viewerId }, select: { userId: true } },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return rows.map((c) => ({
    id: c.id,
    postId: c.postId,
    content: c.content,
    createdAt: c.createdAt.toISOString(),
    editedAt: c.editedAt?.toISOString() ?? null,
    author: c.author,
    likeCount: c._count.likes,
    likedByMe: c.likes.length > 0,
    isMine: c.authorId === viewerId,
  }));
}

export async function getProfile(viewerId: string, username: string) {
  const user = await db.user.findUnique({
    where: { username: username.toLowerCase() },
    select: {
      ...authorSelect,
      bio: true,
      role: true,
      createdAt: true,
      bannedAt: true,
      _count: { select: { posts: true, followers: true, following: true } },
      followers: { where: { followerId: viewerId }, select: { followerId: true } },
    },
  });
  if (!user || user.bannedAt) return null;
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    role: user.role,
    createdAt: user.createdAt,
    postCount: user._count.posts,
    followerCount: user._count.followers,
    followingCount: user._count.following,
    followedByMe: user.followers.length > 0,
    isMe: user.id === viewerId,
  };
}

export function unreadNotificationCount(userId: string) {
  return db.notification.count({ where: { recipientId: userId, read: false } });
}

export function openReportCount() {
  return db.report.count({ where: { status: "OPEN" } });
}
