import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

/** Auth pages are for signed-out visitors only. */
export default async function AuthLayout({ children }: LayoutProps<"/">) {
  if (await getCurrentUser()) redirect("/");
  return children;
}
