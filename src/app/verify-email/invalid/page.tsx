import Link from "next/link";
import { AuthCard } from "@/components/AuthCard";

export default function InvalidVerification() {
  return (
    <AuthCard title="Link expired" subtitle="This verification link is invalid or has already been used.">
      <Link href="/settings" className="btn btn-primary w-full">
        Go to settings to resend
      </Link>
    </AuthCard>
  );
}
