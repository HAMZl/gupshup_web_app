"use client";

import { useActionState, useState, useTransition } from "react";
import { dismissReport, removeReportedContent, setRole, unbanUser } from "@/actions/moderation";
import type { ActionState } from "@/lib/types";
import { ROLE_LABEL, type Role } from "@/lib/permissions";
import { BanModal } from "./BanModal";
import { FieldError, FormMessage } from "./FormMessage";

export function ReportActions({
  reportId,
  target,
  reason,
  user,
}: {
  reportId: string;
  target: "POST" | "COMMENT" | "USER";
  reason: string;
  /** The reported user, for user reports; null when the viewer may not ban them. */
  user?: { id: string; username: string; canBan: boolean };
}) {
  const [pending, startTransition] = useTransition();
  const [banning, setBanning] = useState(false);
  return (
    <>
      <button
        type="button"
        className="btn btn-secondary"
        disabled={pending}
        onClick={() => startTransition(() => dismissReport(reportId))}
      >
        Dismiss
      </button>
      {target === "USER" && user ? (
        <>
          <button
            type="button"
            className="btn btn-danger"
            disabled={!user.canBan}
            title={user.canBan ? undefined : "You can't ban this user"}
            onClick={() => setBanning(true)}
          >
            Ban user
          </button>
          {banning && (
            <BanModal
              open
              onClose={() => setBanning(false)}
              userId={user.id}
              username={user.username}
              defaultReason={reason}
            />
          )}
        </>
      ) : (
        <button
          type="button"
          className="btn btn-danger"
          disabled={pending}
          onClick={() => startTransition(() => removeReportedContent(reportId))}
        >
          {`Remove ${target === "POST" ? "post" : "comment"}`}
        </button>
      )}
    </>
  );
}

export function UnbanButton({ userId, username }: { userId: string; username: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-secondary"
      disabled={pending}
      aria-label={`Unban @${username}`}
      onClick={() => startTransition(() => unbanUser(userId))}
    >
      Unban
    </button>
  );
}

/** Admin-only: appoint or remove moderators and admins by username. */
export function TeamForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(setRole, {});
  return (
    <form action={action} className="card space-y-3 p-4" aria-label="Change a member's role">
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
        <div>
          <label htmlFor="team-username" className="label">
            Username
          </label>
          <input
            id="team-username"
            name="username"
            className="input"
            placeholder="@username"
            defaultValue=""
            aria-describedby="team-username-error"
            required
          />
        </div>
        <div>
          <label htmlFor="team-role" className="label">
            Role
          </label>
          <select id="team-role" name="role" className="input" defaultValue="MODERATOR">
            {(["MODERATOR", "ADMIN", "USER"] as Role[]).map((r) => (
              <option key={r} value={r}>
                {r === "USER" ? "Member (remove role)" : ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Update role"}
        </button>
      </div>
      <FieldError id="team-username-error" errors={state.fieldErrors?.username} />
      <FormMessage state={state} />
    </form>
  );
}

/** Admin-only quick action to remove a team member's role. */
export function RemoveRoleButton({ username }: { username: string }) {
  const [, action, pending] = useActionState<ActionState, FormData>(setRole, {});
  return (
    <form action={action}>
      <input type="hidden" name="username" value={username} />
      <input type="hidden" name="role" value="USER" />
      <button type="submit" className="btn btn-secondary" disabled={pending} aria-label={`Remove @${username}'s role`}>
        Remove role
      </button>
    </form>
  );
}
