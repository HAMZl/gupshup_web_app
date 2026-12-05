"use client";

import { useState, useTransition } from "react";
import { CharCount } from "./CharCount";

/** Inline editor used for both posts and comments. */
export function EditBox({
  initial,
  max,
  allowEmpty,
  onSave,
  onCancel,
}: {
  initial: string;
  max: number;
  allowEmpty?: boolean;
  onSave: (content: string) => Promise<{ error?: string }>;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const invalid = value.length > max || (!allowEmpty && value.trim().length === 0);

  return (
    <div className="mt-2 space-y-2">
      <label htmlFor="edit-box" className="sr-only">
        Edit
      </label>
      <textarea
        id="edit-box"
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={3}
        className="input resize-y"
        aria-describedby="edit-count"
        onKeyDown={(e) => e.key === "Escape" && onCancel()}
      />
      <div className="flex items-center justify-between gap-2">
        <CharCount id="edit-count" length={value.length} max={max} />
        <div className="flex gap-2">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={invalid || pending}
            onClick={() =>
              startTransition(async () => {
                const res = await onSave(value);
                if (res.error) setError(res.error);
              })
            }
          >
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
