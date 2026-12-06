"use client";

import { createContext, use, useCallback, useState, useTransition, type ReactNode } from "react";
import { resendVerification } from "@/actions/auth";
import { isStaff, type Role } from "@/lib/permissions";
import { Modal } from "./Modal";

export type Viewer = { id: string; username: string; role: Role; verified: boolean };

type ViewerContextValue = {
  viewer: Viewer | null;
  canModerate: boolean;
  /** Returns true if the viewer may act; otherwise opens the "verify your email" prompt and returns false. */
  requireVerified: (action: string) => boolean;
};

const ViewerContext = createContext<ViewerContextValue>({
  viewer: null,
  canModerate: false,
  requireVerified: () => false,
});

export function useViewer() {
  return use(ViewerContext);
}

/** The signed-in user's role and verification status, plus the shared verify-email prompt. */
export function ViewerProvider({ viewer, children }: { viewer: Viewer | null; children: ReactNode }) {
  const [prompt, setPrompt] = useState<string | null>(null);
  const requireVerified = useCallback(
    (action: string) => {
      if (viewer?.verified) return true;
      setPrompt(action);
      return false;
    },
    [viewer],
  );
  return (
    <ViewerContext value={{ viewer, canModerate: !!viewer && isStaff(viewer.role), requireVerified }}>
      {children}
      <Modal open={prompt !== null} onClose={() => setPrompt(null)} title="Verify your email first">
        <VerifyPromptBody action={prompt ?? ""} onClose={() => setPrompt(null)} />
      </Modal>
    </ViewerContext>
  );
}

function VerifyPromptBody({ action, onClose }: { action: string; onClose: () => void }) {
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-4">
      <p className="text-muted">
        To {action}, please confirm your email address using the link we sent when you signed up. This keeps
        GupShup free of throwaway accounts.
      </p>
      {message && (
        <p role="status" className="rounded-xl bg-brand-soft px-3 py-2 text-sm">
          {message}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Close
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await resendVerification();
              setMessage(res.error ?? res.message);
            })
          }
        >
          {pending ? "Sending…" : "Resend verification email"}
        </button>
      </div>
    </div>
  );
}
