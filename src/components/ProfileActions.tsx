"use client";

import { useState } from "react";
import { FollowButton } from "./FollowButton";
import { Menu } from "./Menu";
import { ReportModal } from "./ReportModal";

export function ProfileActions({
  userId,
  username,
  following,
  followerCount,
  followingCount,
}: {
  userId: string;
  username: string;
  following: boolean;
  followerCount: number;
  followingCount: number;
}) {
  const [followers, setFollowers] = useState(followerCount);
  const [reporting, setReporting] = useState(false);
  return (
    <>
      <div className="flex items-center gap-2">
        <FollowButton userId={userId} username={username} following={following} onChange={setFollowers} />
        <Menu label={`More actions for @${username}`} items={[{ label: "Report user", onSelect: () => setReporting(true), danger: true }]} />
      </div>
      <FollowCounts followers={followers} following={followingCount} />
      {reporting && <ReportModal open onClose={() => setReporting(false)} target="USER" targetId={userId} />}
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
