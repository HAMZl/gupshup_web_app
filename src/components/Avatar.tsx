import type { UserSummary } from "@/lib/types";

const SIZES = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-20 w-20 text-2xl" };

/** Avatar image, or initials on a colour derived from the username. */
export function Avatar({ user, size = "md" }: { user: Pick<UserSummary, "username" | "displayName" | "avatarUrl">; size?: keyof typeof SIZES }) {
  const name = user.displayName || user.username;
  if (user.avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.avatarUrl} alt="" className={`${SIZES[size]} shrink-0 rounded-full object-cover`} />;
  }
  const hue = [...user.username].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0);
  return (
    <span
      aria-hidden="true"
      className={`${SIZES[size]} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white`}
      style={{ backgroundColor: `hsl(${hue} 55% 38%)` }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function displayName(user: Pick<UserSummary, "username" | "displayName">) {
  return user.displayName || user.username;
}
