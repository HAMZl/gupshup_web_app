import type { Metadata } from "next";
import { AuthCard } from "@/components/AuthCard";
import { RegisterForm } from "@/components/forms/AuthForms";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthCard
      title="Join GupShup"
      subtitle="Share posts, photos and culture with an open-minded community."
      urdu="محفل میں شامل ہوں"
    >
      <RegisterForm />
    </AuthCard>
  );
}
