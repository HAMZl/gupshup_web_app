"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { createPost } from "@/actions/posts";
import { ALT_MAX, IMAGE_MAX_BYTES, POST_MAX } from "@/lib/limits";
import type { ActionState, CurrentUserLite } from "@/lib/client-types";
import { Avatar } from "./Avatar";
import { CharCount } from "./CharCount";
import { FieldError, FormMessage } from "./FormMessage";
import { ImageIcon, XIcon } from "./icons";

const ACCEPT = "image/jpeg,image/png,image/gif,image/webp";

export function PostComposer({ user }: { user: CurrentUserLite }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(createPost, {});
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string>();
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Clear the form after a successful post.
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    if (state.ok) {
      setText("");
      setPreview(null);
    }
  }
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setImageError(undefined);
    if (!file) return setPreview(null);
    if (file.size > IMAGE_MAX_BYTES) {
      setImageError("Images must be 4 MB or smaller");
      e.target.value = "";
      return setPreview(null);
    }
    setPreview(URL.createObjectURL(file));
  }

  function removeImage() {
    if (fileRef.current) fileRef.current.value = "";
    setPreview(null);
  }

  const over = text.length > POST_MAX;
  const empty = text.trim().length === 0 && !preview;

  return (
    <form
      ref={formRef}
      className="card p-4"
      aria-label="Create a post"
      onSubmit={(e) => {
        // Submit manually so a failed post keeps its text, image and alt text.
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <div className="flex gap-3">
        <Avatar user={user} />
        <div className="min-w-0 flex-1 space-y-3">
          <label htmlFor="post-content" className="sr-only">
            What&apos;s on your mind?
          </label>
          <textarea
            id="post-content"
            name="content"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder="Kya chal raha hai? Share some gupshup…"
            className="input resize-none border-0 bg-transparent px-0 text-lg focus:ring-0"
            aria-describedby="post-count post-content-error"
            aria-invalid={over || undefined}
          />
          <FieldError id="post-content-error" errors={state.fieldErrors?.content} />

          {preview && (
            <div className="space-y-2">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Selected image preview" className="max-h-80 rounded-xl border border-border" />
                <button
                  type="button"
                  onClick={removeImage}
                  className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white"
                  aria-label="Remove image"
                >
                  <XIcon width={16} height={16} />
                </button>
              </div>
              <label htmlFor="post-alt" className="label">
                Image description (alt text)
              </label>
              <input
                id="post-alt"
                name="imageAlt"
                maxLength={ALT_MAX}
                className="input"
                placeholder="Describe the image for people using screen readers"
              />
            </div>
          )}
          {imageError && (
            <p role="alert" className="field-error">
              {imageError}
            </p>
          )}
          <FormMessage state={{ error: state.error }} />

          <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
            <div className="flex items-center gap-3">
              <label className="icon-btn cursor-pointer text-brand hover:text-brand" title="Add image">
                <ImageIcon />
                <span className="sr-only">Add image</span>
                <input
                  ref={fileRef}
                  type="file"
                  name="image"
                  accept={ACCEPT}
                  onChange={onFile}
                  className="sr-only"
                />
              </label>
              <CharCount id="post-count" length={text.length} max={POST_MAX} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={empty || over || pending}>
              {pending ? "Posting…" : "Post"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
