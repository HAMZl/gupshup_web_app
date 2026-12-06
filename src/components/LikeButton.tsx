"use client";

import { useOptimistic, useState, useTransition } from "react";
import { compactNumber } from "@/lib/format";
import { HeartIcon } from "./icons";
import { useViewer } from "./ViewerProvider";

/** Optimistic like toggle: the UI updates instantly, then reconciles with the server's count. */
export function LikeButton({
  liked,
  count,
  onSet,
  noun,
}: {
  liked: boolean;
  count: number;
  onSet: (like: boolean) => Promise<{ liked: boolean; count: number }>;
  noun: "post" | "comment";
}) {
  const [state, setState] = useState({ liked, count });
  const [optimistic, setOptimistic] = useOptimistic(state);
  const [, startTransition] = useTransition();
  const { requireVerified } = useViewer();

  function toggle() {
    if (!requireVerified(`like ${noun}s`)) return;
    const next = !optimistic.liked;
    startTransition(async () => {
      setOptimistic({ liked: next, count: optimistic.count + (next ? 1 : -1) });
      try {
        setState(await onSet(next));
      } catch {
        // Leave state unchanged; the optimistic value reverts automatically.
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={optimistic.liked}
      aria-label={`${optimistic.liked ? "Unlike" : "Like"} ${noun}, ${optimistic.count} like${optimistic.count === 1 ? "" : "s"}`}
      className={`icon-btn ${optimistic.liked ? "text-like hover:text-like" : "hover:text-like"}`}
    >
      <HeartIcon filled={optimistic.liked} width={18} height={18} />
      <span className="tabular-nums">{optimistic.count > 0 ? compactNumber(optimistic.count) : ""}</span>
    </button>
  );
}
