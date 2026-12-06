"use client";

import { useState, useTransition } from "react";
import { resendVerification } from "@/actions/auth";

export function VerifyBanner({
  text = "Please verify your email address. We sent you a link when you signed up.",
}: {
  text?: string;
}) {
  const [msg, setMsg] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-brand-soft px-4 py-3 text-sm">
      <span>{msg ?? text}</span>
      {!msg && (
        <button
          type="button"
          className="font-semibold text-brand underline-offset-2 hover:underline"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await resendVerification();
              setMsg(res.error ?? res.message);
            })
          }
        >
          {pending ? "Sending…" : "Resend email"}
        </button>
      )}
    </div>
  );
}
