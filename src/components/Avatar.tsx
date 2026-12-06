import { ARCH_PATH } from "./ornaments";
import type { UserSummary } from "@/lib/types";

/** Colours from Pakistani craft: Multani blue pottery, ajrak indigo and madder, ochre, emerald, truck-art teal. */
const AVATAR_COLOURS = ["#1f4e8c", "#2f3a7a", "#8a2432", "#9a5a14", "#0b5d3b", "#136a6a", "#5b4a8b", "#6b5a1e"];

const SIZES = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-20 w-20 text-2xl" };

/** Avatar image, or initials on a colour derived from the username. */
export function Avatar({
  user,
  size = "md",
}: {
  user: Pick<UserSummary, "username" | "displayName" | "avatarUrl">;
  size?: keyof typeof SIZES;
}) {
  const name = user.displayName || user.username;
  if (user.avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.avatarUrl} alt="" className={`${SIZES[size]} shrink-0 rounded-full object-cover`} />;
  }
  const colour =
    AVATAR_COLOURS[[...user.username].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 0) % AVATAR_COLOURS.length];
  return (
    <span
      aria-hidden="true"
      className={`${SIZES[size]} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white`}
      style={{ backgroundColor: colour }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function displayName(user: Pick<UserSummary, "username" | "displayName">) {
  return user.displayName || user.username;
}

/** Large profile picture framed in a mehrab (pointed arch), with a gold outline. */
export function ArchAvatar({ user }: { user: Pick<UserSummary, "username" | "displayName" | "avatarUrl"> }) {
  const name = user.displayName || user.username;
  const colour =
    AVATAR_COLOURS[[...user.username].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 0) % AVATAR_COLOURS.length];
  return (
    <div className="relative h-28 w-24 shrink-0">
      <svg viewBox="-3 -3 102 118" className="absolute -inset-[3px] h-[118px] w-[102px]" aria-hidden="true">
        <path d={ARCH_PATH} fill="var(--surface)" stroke="var(--accent)" strokeWidth="5" />
      </svg>
      <div className="absolute inset-0" style={{ clipPath: `path("${ARCH_PATH}")` }}>
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center pt-4 font-display text-4xl font-semibold text-white"
            style={{ backgroundColor: colour }}
          >
            {name.slice(0, 1).toUpperCase()}
          </span>
        )}
      </div>
    </div>
  );
}
