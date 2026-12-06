"use client";

import { useActionState, useState } from "react";
import { createComment } from "@/actions/posts";
import { COMMENT_MAX } from "@/lib/limits";
import type { ActionState, CurrentUserLite } from "@/lib/client-types";
import { Avatar } from "./Avatar";
import { CharCount } from "./CharCount";
import { FieldError, FormMessage } from "./FormMessage";

export function CommentComposer({ postId, user }: { postId: string; user: CurrentUserLite }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createComment, {});
  const [text, setText] = useState("");
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    if (state.ok) setText("");
  }
  const over = text.length > COMMENT_MAX;

  return (
    <form action={action} className="card p-4" aria-label="Add a comment">
      <input type="hidden" name="postId" value={postId} />
      <div className="flex gap-3">
        <Avatar user={user} size="sm" />
        <div className="min-w-0 flex-1 space-y-2">
          <label htmlFor="comment-content" className="sr-only">
            Write a comment
          </label>
          <textarea
            id="comment-content"
            name="content"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            placeholder="Apni raye dein: add to the gupshup…"
            className="input resize-none"
            aria-describedby="comment-count comment-content-error"
            aria-invalid={over || undefined}
          />
          <FieldError id="comment-content-error" errors={state.fieldErrors?.content} />
          <FormMessage state={{ error: state.error }} />
          <div className="flex items-center justify-between">
            <CharCount id="comment-count" length={text.length} max={COMMENT_MAX} />
            <button type="submit" className="btn btn-primary" disabled={!text.trim() || over || pending}>
              {pending ? "Replying…" : "Reply"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
