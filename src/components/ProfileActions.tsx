"use client";

import { useState } from "react";
import { FollowButton } from "./FollowButton";
import { Menu } from "./Menu";
import { ReportModal } from "./ReportModal";
import { BanModal } from "./BanModal";
import type { MenuItem } from "./Menu";

export function ProfileActions({
  userId,
  username,
  following,
  followerCount,
  followingCount,
  canBan,
}: {
  userId: string;
  username: string;
  following: boolean;
  followerCount: number;
  followingCount: number;
  /** Whether the viewer (a moderator or admin) may ban this user. */
  canBan: boolean;
}) {
  const [followers, setFollowers] = useState(followerCount);
  const [reporting, setReporting] = useState(false);
  const [banning, setBanning] = useState(false);
  const items: MenuItem[] = [{ label: "Report user", onSelect: () => setReporting(true), danger: true }];
  if (canBan) items.push({ label: "Ban user", onSelect: () => setBanning(true), danger: true });
  return (
    <>
      <div className="flex items-center gap-2">
        <FollowButton userId={userId} username={username} following={following} onChange={setFollowers} />
        <Menu label={`More actions for @${username}`} items={items} />
      </div>
      <FollowCounts followers={followers} following={followingCount} />
      {reporting && <ReportModal open onClose={() => setReporting(false)} target="USER" targetId={userId} />}
      {banning && <BanModal open onClose={() => setBanning(false)} userId={userId} username={username} />}
    </>
  );
}

export function FollowCounts({ followers, following }: { followers: number; following: number }) {
  return (
    <p className="mt-3 flex gap-4 text-sm text-muted" aria-live="polite">
      <span>
        <strong className="text-fg">{following}</strong> following
      </span>
      <span>
        <strong className="text-fg">{followers}</strong> follower{followers === 1 ? "" : "s"}
      </span>
    </p>
  );
}
