"use client";

import { useEffect } from "react";
import { markAllNotificationsRead } from "@/actions/social";

/** Marks notifications read once they've been seen. */
export function MarkRead({ hasUnread }: { hasUnread: boolean }) {
  useEffect(() => {
    if (hasUnread) void markAllNotificationsRead();
  }, [hasUnread]);
  return null;
}
