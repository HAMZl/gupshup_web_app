"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deletePost, editPost } from "@/actions/posts";
import { setPostLike } from "@/actions/social";
import { POST_MAX } from "@/lib/limits";
import type { PostView } from "@/lib/types";
import { Avatar, displayName } from "./Avatar";
import { CommentIcon } from "./icons";
import { LikeButton } from "./LikeButton";
import { Menu, type MenuItem } from "./Menu";
import { ConfirmModal } from "./Modal";
import { ReportModal } from "./ReportModal";
import { RelativeTime } from "./RelativeTime";
import { EditBox } from "./EditBox";

export function PostCard({
  post,
  isAdmin,
  detail,
  onDeleted,
}: {
  post: PostView;
  isAdmin?: boolean;
  detail?: boolean;
  onDeleted?: (id: string) => void;
}) {
  const router = useRouter();
  const [content, setContent] = useState(post.content);
  const [edited, setEdited] = useState(post.editedAt);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [pending, startTransition] = useTransition();

  if (deleted) return null;

  const items: MenuItem[] = [];
  if (post.isMine) items.push({ label: "Edit", onSelect: () => setEditing(true) });
  if (post.isMine || isAdmin) items.push({ label: "Delete", onSelect: () => setConfirming(true), danger: true });
  if (!post.isMine) items.push({ label: "Report", onSelect: () => setReporting(true), danger: true });

  const name = displayName(post.author);
  const headingId = `post-${post.id}-author`;

  return (
    <article aria-labelledby={headingId} className="card p-4">
      <div className="flex gap-3">
        <Link href={`/u/${post.author.username}`} tabIndex={-1} aria-hidden="true">
          <Avatar user={post.author} />
        </Link>
        <div className="min-w-0 flex-1">
          <header className="flex items-start justify-between gap-2">
            <div className="min-w-0 text-sm">
              <Link id={headingId} href={`/u/${post.author.username}`} className="font-semibold hover:underline">
                {name}
              </Link>{" "}
              <span className="text-muted">
                @{post.author.username} ·{" "}
                <Link href={`/post/${post.id}`} className="hover:underline">
                  <RelativeTime date={post.createdAt} />
                </Link>
                {edited && <span> · edited</span>}
              </span>
            </div>
            <Menu label={`More actions for ${name}'s post`} items={items} />
          </header>

          {editing ? (
            <EditBox
              initial={content}
              max={POST_MAX}
              allowEmpty={!!post.imageUrl}
              onCancel={() => setEditing(false)}
              onSave={async (value) => {
                const res = await editPost(post.id, value);
                if (res.ok) {
                  setContent(value.trim());
                  setEdited(new Date().toISOString());
                  setEditing(false);
                }
                return res;
              }}
            />
          ) : (
            content && (
              <p className={`mt-1 whitespace-pre-wrap break-words ${detail ? "text-lg" : ""}`}>{content}</p>
            )
          )}

          {post.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.imageUrl}
              alt={post.imageAlt ?? ""}
              loading="lazy"
              className="mt-3 block h-auto max-h-[32rem] max-w-full rounded-xl border border-border"
            />
          )}

          <footer className="-ml-2 mt-2 flex items-center gap-4">
            <LikeButton
              noun="post"
              liked={post.likedByMe}
              count={post.likeCount}
              onSet={(like) => setPostLike(post.id, like)}
            />
            <Link
              href={`/post/${post.id}`}
              className="icon-btn"
              aria-label={`${post.commentCount} comment${post.commentCount === 1 ? "" : "s"}, view post`}
            >
              <CommentIcon width={18} height={18} />
              <span className="tabular-nums">{post.commentCount > 0 ? post.commentCount : ""}</span>
            </Link>
          </footer>
        </div>
      </div>

      <ConfirmModal
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete post?"
        body="This can't be undone. The post, its comments and likes will be removed."
        confirmLabel="Delete"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const res = await deletePost(post.id);
            setConfirming(false);
            if (res.ok) {
              setDeleted(true);
              onDeleted?.(post.id);
              if (detail) router.push("/");
            }
          })
        }
      />
      {reporting && (
        <ReportModal open={reporting} onClose={() => setReporting(false)} target="POST" targetId={post.id} />
      )}
    </article>
  );
}
