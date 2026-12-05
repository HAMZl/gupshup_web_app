"use client";

import { useActionState, useState } from "react";
import { reportContent } from "@/actions/moderation";
import { REPORT_REASON_MAX } from "@/lib/limits";
import type { ActionState } from "@/lib/types";
import { Modal } from "./Modal";
import { FieldError, FormMessage } from "./FormMessage";

const REASONS = ["Hate or harassment", "Spam", "Violence or threats", "Misinformation", "Something else"];

export function ReportModal({
  open,
  onClose,
  target,
  targetId,
}: {
  open: boolean;
  onClose: () => void;
  target: "POST" | "COMMENT" | "USER";
  targetId: string;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(reportContent, {});
  const [category, setCategory] = useState(REASONS[0]);
  const noun = target === "POST" ? "post" : target === "COMMENT" ? "comment" : "user";

  return (
    <Modal open={open} onClose={onClose} title={`Report ${noun}`}>
      {state.ok ? (
        <div className="space-y-4">
          <FormMessage state={state} />
          <div className="flex justify-end">
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <form action={action} className="space-y-4">
          <input type="hidden" name="target" value={target} />
          <input type="hidden" name="targetId" value={targetId} />
          <fieldset>
            <legend className="label">What&apos;s wrong with this {noun}?</legend>
            <div className="space-y-1">
              {REASONS.map((r) => (
                <label key={r} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="category"
                    value={r}
                    checked={category === r}
                    onChange={() => setCategory(r)}
                    className="accent-[var(--brand)]"
                  />
                  {r}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="report-details" className="label">
              Details
            </label>
            <textarea
              id="report-details"
              name="details"
              rows={3}
              maxLength={REPORT_REASON_MAX - 40}
              className="input resize-none"
              placeholder="Optional: anything that helps moderators"
            />
          </div>
          <input type="hidden" name="reason" value={category} />
          <FieldError id="report-reason-error" errors={state.fieldErrors?.reason} />
          <FormMessage state={state} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-danger" disabled={pending}>
              {pending ? "Sending…" : "Submit report"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
