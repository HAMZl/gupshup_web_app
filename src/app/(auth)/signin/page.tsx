import type { Metadata } from "next";
import { AuthCard } from "@/components/AuthCard";
import { SignInForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  const notice = sp.reset ? "Password updated. Sign in with your new password." : undefined;
  return (
    <AuthCard title="Welcome back" subtitle="Sign in to join the gupshup." urdu="خوش آمدید">
      <SignInForm next={next} notice={notice} />
    </AuthCard>
  );
}
