"use client";

import { useActionState, useState } from "react";
import { changePassword } from "@/actions/auth";
import { updateProfile } from "@/actions/profile";
import { BIO_MAX, DISPLAY_NAME_MAX, IMAGE_MAX_BYTES } from "@/lib/limits";
import type { ActionState, CurrentUserLite } from "@/lib/client-types";
import { Avatar } from "../Avatar";
import { CharCount } from "../CharCount";
import { Field } from "../Field";
import { FieldError, FormMessage } from "../FormMessage";

export function ProfileForm({ user }: { user: CurrentUserLite & { bio: string | null } }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateProfile, {});
  const [bio, setBio] = useState(user.bio ?? "");
  const [preview, setPreview] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string>();
  const e = state.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-4">
      <div className="flex items-center gap-4">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-20 w-20 rounded-full object-cover" />
        ) : (
          <Avatar user={user} size="lg" />
        )}
        <div className="space-y-2">
          <label htmlFor="avatar" className="label">
            Profile picture
          </label>
          <input
            id="avatar"
            name="avatar"
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            className="block text-sm file:mr-3 file:rounded-full file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-fg"
            aria-describedby="avatar-error"
            onChange={(ev) => {
              const f = ev.target.files?.[0];
              setAvatarError(undefined);
              // Check size before uploading: oversized files are rejected by the server outright.
              if (f && f.size > IMAGE_MAX_BYTES) {
                setAvatarError("Images must be 4 MB or smaller");
                ev.target.value = "";
                setPreview(null);
                return;
              }
              setPreview(f ? URL.createObjectURL(f) : null);
            }}
          />
          {user.avatarUrl && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="removeAvatar" /> Remove current picture
            </label>
          )}
          <FieldError id="avatar-error" errors={avatarError ? [avatarError] : e.avatar} />
        </div>
      </div>
      <Field
        label="Display name"
        name="displayName"
        defaultValue={user.displayName ?? ""}
        maxLength={DISPLAY_NAME_MAX}
        errors={e.displayName}
      />
      <div>
        <label htmlFor="bio" className="label">
          Bio
        </label>
        <textarea
          id="bio"
          name="bio"
          rows={3}
          value={bio}
          onChange={(ev) => setBio(ev.target.value)}
          className="input resize-none"
          aria-describedby="bio-count bio-error"
        />
        <CharCount id="bio-count" length={bio.length} max={BIO_MAX} />
        <FieldError id="bio-error" errors={e.bio} />
      </div>
      <FormMessage state={state} />
      <button type="submit" className="btn btn-primary" disabled={pending || bio.length > BIO_MAX}>
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(changePassword, {});
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" key={state.ok ? "done" : "form"}>
      <Field
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        errors={e.currentPassword}
      />
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        errors={e.password}
      />
      <Field
        label="Repeat new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={e.confirmPassword}
      />
      <FormMessage state={state} />
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
