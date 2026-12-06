"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { banUser } from "@/actions/moderation";
import { Modal } from "./Modal";

export function BanModal({
  open,
  onClose,
  userId,
  username,
  defaultReason = "",
}: {
  open: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  defaultReason?: string;
}) {
  const router = useRouter();
  const [reason, setReason] = useState(defaultReason);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  return (
    <Modal open={open} onClose={onClose} title={`Ban @${username}?`}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await banUser(userId, reason);
            if (res.error) return setError(res.error);
            onClose();
            router.refresh();
          });
        }}
      >
        <p className="text-sm text-muted">
          They&apos;ll be signed out everywhere and won&apos;t be able to sign back in. Their posts are hidden while the
          ban lasts. You can unban them later from the moderation page.
        </p>
        <div>
          <label htmlFor="ban-reason" className="label">
            Reason (shown to the user)
          </label>
          <textarea
            id="ban-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={300}
            className="input resize-none"
            placeholder="e.g. Repeated harassment of other members"
            aria-describedby={error ? "ban-error" : undefined}
          />
          {error && (
            <p id="ban-error" role="alert" className="field-error">
              {error}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-danger" disabled={pending || reason.trim().length < 3}>
            {pending ? "Banning…" : "Ban user"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
