"use client";

import Link from "next/link";
import { useActionState } from "react";
import { register, requestPasswordReset, resetPassword, signIn } from "@/actions/auth";
import type { ActionState } from "@/lib/types";
import { Field } from "../Field";
import { FormMessage } from "../FormMessage";

function Submit({ pending, label, busy }: { pending: boolean; label: string; busy: string }) {
  return (
    <button type="submit" className="btn btn-primary w-full py-2.5" disabled={pending}>
      {pending ? busy : label}
    </button>
  );
}

export function SignInForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(signIn, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      {notice && <FormMessage state={{ message: notice }} />}
      {next && <input type="hidden" name="next" value={next} />}
      <Field
        label="Email or username"
        name="identifier"
        autoComplete="username"
        required
        defaultValue={state.values?.identifier}
        errors={state.fieldErrors?.identifier}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        errors={state.fieldErrors?.password}
      />
      <div className="text-right text-sm">
        <Link href="/forgot-password" className="text-brand hover:underline">
          Forgot password?
        </Link>
      </div>
      <FormMessage state={state} />
      <Submit pending={pending} label="Sign in" busy="Signing in…" />
      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href="/register" className="font-semibold text-brand hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(register, {});
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <Field
        label="Username"
        name="username"
        autoComplete="username"
        required
        minLength={3}
        maxLength={20}
        hint="3–20 characters: letters, numbers and underscores"
        defaultValue={state.values?.username}
        errors={e.username}
      />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={e.email}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters"
        errors={e.password}
      />
      <Field
        label="Repeat password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={e.confirmPassword}
      />
      <FormMessage state={state} />
      <Submit pending={pending} label="Create account" busy="Creating account…" />
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/signin" className="font-semibold text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(requestPasswordReset, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.fieldErrors?.email}
      />
      <FormMessage state={state} />
      <Submit pending={pending} label="Send reset link" busy="Sending…" />
      <p className="text-center text-sm">
        <Link href="/signin" className="text-brand hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(resetPassword, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        errors={state.fieldErrors?.password}
      />
      <Field
        label="Repeat new password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={state.fieldErrors?.confirmPassword}
      />
      <FormMessage state={state} />
      <Submit pending={pending} label="Set new password" busy="Saving…" />
    </form>
  );
}
