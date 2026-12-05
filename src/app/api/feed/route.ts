import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getFeed, type FeedKind } from "@/lib/queries";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const p = req.nextUrl.searchParams;
  const userId = p.get("userId");
  const kind: FeedKind = userId
    ? { kind: "user", userId }
    : p.get("tab") === "following"
      ? { kind: "following" }
      : { kind: "everyone" };
  try {
    return Response.json(await getFeed(user.id, kind, p.get("cursor")));
  } catch {
    return Response.json({ error: "Bad cursor" }, { status: 400 });
  }
}
