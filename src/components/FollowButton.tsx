"use client";

import { useState, useTransition } from "react";
import { setFollow } from "@/actions/social";
import { useViewer } from "./ViewerProvider";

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
  const { requireVerified } = useViewer();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={following}
      aria-label={`${following ? "Unfollow" : "Follow"} @${username}`}
      className={`btn ${following ? "btn-secondary" : "btn-primary"}`}
      onClick={() =>
        requireVerified("follow people") &&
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
