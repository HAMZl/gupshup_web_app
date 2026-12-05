"use client";

import { useState, useTransition } from "react";
import { setFollow } from "@/actions/social";

export function FollowButton({
  userId,
  username,
  following: initial,
  onChange,
}: {
  userId: string;
  username: string;
  following: boolean;
  onChange?: (followers: number) => void;
}) {
  const [following, setFollowing] = useState(initial);
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={following}
      aria-label={`${following ? "Unfollow" : "Follow"} @${username}`}
      className={`btn ${following ? "btn-secondary" : "btn-primary"}`}
      onClick={() =>
        startTransition(async () => {
          const res = await setFollow(userId, !following);
          setFollowing(res.following);
          onChange?.(res.followers);
        })
      }
    >
      {following ? "Following" : "Follow"}
    </button>
  );
}
