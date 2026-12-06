"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteComment, editComment } from "@/actions/posts";
import { setCommentLike } from "@/actions/social";
import { COMMENT_MAX } from "@/lib/limits";
import type { CommentView } from "@/lib/types";
import { Avatar, displayName } from "./Avatar";
import { EditBox } from "./EditBox";
import { LikeButton } from "./LikeButton";
import { Menu, type MenuItem } from "./Menu";
import { ConfirmModal } from "./Modal";
import { RelativeTime } from "./RelativeTime";
import { ReportModal } from "./ReportModal";
import { useViewer } from "./ViewerProvider";

export function CommentItem({ comment }: { comment: CommentView }) {
  const { canModerate } = useViewer();
  const [content, setContent] = useState(comment.content);
  const [edited, setEdited] = useState(comment.editedAt);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [pending, startTransition] = useTransition();
  if (deleted) return null;

  const items: MenuItem[] = [];
  if (comment.isMine) items.push({ label: "Edit", onSelect: () => setEditing(true) });
  if (comment.isMine || canModerate) items.push({ label: "Delete", onSelect: () => setConfirming(true), danger: true });
  if (!comment.isMine) items.push({ label: "Report", onSelect: () => setReporting(true), danger: true });
  const name = displayName(comment.author);

  return (
    <li className="flex gap-3 px-4 py-3">
      <Link href={`/u/${comment.author.username}`} tabIndex={-1} aria-hidden="true">
        <Avatar user={comment.author} size="sm" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-sm">
            <Link href={`/u/${comment.author.username}`} className="font-semibold hover:underline">
              {name}
            </Link>{" "}
            <span className="text-muted">
              @{comment.author.username} · <RelativeTime date={comment.createdAt} />
              {edited && " · edited"}
            </span>
          </p>
          <Menu label={`More actions for ${name}'s comment`} items={items} />
        </div>
        {editing ? (
          <EditBox
            initial={content}
            max={COMMENT_MAX}
            onCancel={() => setEditing(false)}
            onSave={async (value) => {
              const res = await editComment(comment.id, value);
              if (res.ok) {
                setContent(value.trim());
                setEdited(new Date().toISOString());
                setEditing(false);
              }
              return res;
            }}
          />
        ) : (
          <p className="whitespace-pre-wrap break-words">{content}</p>
        )}
        <div className="-ml-2 mt-1">
          <LikeButton
            noun="comment"
            liked={comment.likedByMe}
            count={comment.likeCount}
            onSet={(like) => setCommentLike(comment.id, like)}
          />
        </div>
      </div>
      <ConfirmModal
        open={confirming}
        onClose={() => setConfirming(false)}
        title="Delete comment?"
        body="This can't be undone."
        confirmLabel="Delete"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const res = await deleteComment(comment.id);
            setConfirming(false);
            if (res.ok) setDeleted(true);
          })
        }
      />
      {reporting && (
        <ReportModal open={reporting} onClose={() => setReporting(false)} target="COMMENT" targetId={comment.id} />
      )}
    </li>
  );
}
