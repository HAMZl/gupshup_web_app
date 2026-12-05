"use client";

import { useTransition } from "react";
import { actionReport, dismissReport, unbanUser } from "@/actions/moderation";

export function ReportActions({
  reportId,
  target,
  disableAction,
}: {
  reportId: string;
  target: "POST" | "COMMENT" | "USER";
  disableAction?: boolean;
}) {
  const [pending, startTransition] = useTransition();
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
      <button
        type="button"
        className="btn btn-danger"
        disabled={pending || disableAction}
        onClick={() => startTransition(() => actionReport(reportId))}
      >
        {target === "USER" ? "Ban user" : `Remove ${target === "POST" ? "post" : "comment"}`}
      </button>
    </>
  );
}

export function UnbanButton({ userId }: { userId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-secondary"
      disabled={pending}
      onClick={() => startTransition(() => unbanUser(userId))}
    >
      Unban
    </button>
  );
}
