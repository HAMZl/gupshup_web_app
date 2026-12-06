import Link from "next/link";
import { signOut } from "@/actions/auth";
import { openReportCount, unreadNotificationCount } from "@/lib/queries";
import { isStaff } from "@/lib/permissions";
import type { CurrentUser } from "@/lib/auth";
import { Avatar } from "./Avatar";
import { Logo } from "./Logo";
import { BellIcon, HomeIcon, LogOutIcon, SettingsIcon, ShieldIcon, UserIcon } from "./icons";
import { NavLink } from "./NavLink";
import { ThemeToggle } from "./ThemeToggle";

export async function Nav({ user }: { user: CurrentUser | null }) {
  const staff = !!user && isStaff(user.role);
  const [unread, reports] = await Promise.all([
    user ? unreadNotificationCount(user.id) : 0,
    staff ? openReportCount() : 0,
  ]);
  const badge = unread > 99 ? "99+" : String(unread);
  const reportBadge = reports > 99 ? "99+" : String(reports);
  const moderationLink = staff && (
    <NavLink
      href="/admin"
      label={reports ? `Moderation, ${reportBadge} open reports` : "Moderation"}
      icon={<ShieldIcon />}
      badge={reports ? reportBadge : undefined}
    />
  );

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Logo />
          {user ? (
            <nav aria-label="Main" className="flex items-center gap-1">
              {/* On small screens these move to the bottom bar. */}
              <div className="hidden items-center gap-1 sm:flex">
                <NavLink href="/" label="Home" icon={<HomeIcon />} />
                <NavLink
                  href="/notifications"
                  label={unread ? `Notifications, ${badge} unread` : "Notifications"}
                  icon={<BellIcon />}
                  badge={unread ? badge : undefined}
                />
                <NavLink href={`/u/${user.username}`} label="Profile" icon={<UserIcon />} />
                <NavLink href="/settings" label="Settings" icon={<SettingsIcon />} />
                {moderationLink}
              </div>
              <ThemeToggle />
              <form action={signOut}>
                <button type="submit" className="icon-btn" aria-label="Sign out" title="Sign out">
                  <LogOutIcon />
                </button>
              </form>
              <Link href={`/u/${user.username}`} className="ml-1 hidden sm:block" aria-hidden="true" tabIndex={-1}>
                <Avatar user={user} size="sm" />
              </Link>
            </nav>
          ) : (
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link href="/signin" className="btn btn-secondary">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary">
                Join
              </Link>
            </div>
          )}
        </div>
        <div className="border-ornament" aria-hidden="true" />
      </header>
      {/* Outside <header>: its backdrop-filter would otherwise trap position: fixed. */}
      {user && (
        <nav
          aria-label="Main mobile"
          className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-border bg-surface py-1 sm:hidden"
        >
          <NavLink href="/" label="Home" icon={<HomeIcon />} />
          <NavLink
            href="/notifications"
            label={unread ? `Notifications, ${badge} unread` : "Notifications"}
            icon={<BellIcon />}
            badge={unread ? badge : undefined}
          />
          <NavLink href={`/u/${user.username}`} label="Profile" icon={<UserIcon />} />
          <NavLink href="/settings" label="Settings" icon={<SettingsIcon />} />
          {moderationLink}
        </nav>
      )}
    </>
  );
}
