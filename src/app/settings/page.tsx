import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ChangePasswordForm, ProfileForm } from "@/components/forms/SettingsForms";
import { VerifyBanner } from "@/components/VerifyBanner";
import { FormMessage } from "@/components/FormMessage";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const user = await requireUser();
  const { verified } = await searchParams;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>
      {verified && <FormMessage state={{ message: "Thanks! Your email is verified." }} />}

      <section aria-labelledby="profile-heading" className="card p-5">
        <h2 id="profile-heading" className="mb-4 text-lg font-semibold">
          Profile
        </h2>
        <ProfileForm user={user} />
      </section>

      <section aria-labelledby="account-heading" className="card p-5">
        <h2 id="account-heading" className="mb-1 text-lg font-semibold">
          Account
        </h2>
        <p className="mb-4 text-sm text-muted">
          @{user.username} · {user.email} {user.emailVerified ? "(verified)" : "(not verified)"}
        </p>
        {!user.emailVerified && (
          <div className="mb-4">
            <VerifyBanner />
          </div>
        )}
        <h3 className="mb-3 font-semibold">Change password</h3>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
