"use client";

import { timeAgo } from "@/lib/format";

export function RelativeTime({ date }: { date: string }) {
  const d = new Date(date);
  return (
    <time dateTime={date} title={d.toLocaleString("en-GB")} suppressHydrationWarning>
      {timeAgo(d)}
    </time>
  );
}
