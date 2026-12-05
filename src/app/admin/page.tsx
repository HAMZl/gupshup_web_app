import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { RelativeTime } from "@/components/RelativeTime";
import { ReportActions, UnbanButton } from "@/components/AdminActions";

export const metadata: Metadata = { title: "Moderation" };

export default async function AdminPage() {
  await requireAdmin();
  const [reports, banned] = await Promise.all([
    db.report.findMany({
      where: { status: "OPEN" },
      include: {
        reporter: { select: { username: true } },
        post: { select: { id: true, content: true, imageUrl: true, author: { select: { username: true } } } },
        comment: { select: { content: true, postId: true, author: { select: { username: true } } } },
        user: { select: { username: true, bio: true, role: true } },
      },
      orderBy: { createdAt: "asc" },
      take: 100,
    }),
    db.user.findMany({
      where: { bannedAt: { not: null } },
      select: { id: true, username: true, bannedAt: true },
      orderBy: { bannedAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Moderation</h1>

      <section aria-labelledby="queue-heading" className="space-y-3">
        <h2 id="queue-heading" className="text-lg font-semibold">
          Open reports ({reports.length})
        </h2>
        {reports.length === 0 && <p className="card p-6 text-center text-muted">The queue is empty. 🎉</p>}
        {reports.map((r) => {
          const author = r.post?.author.username ?? r.comment?.author.username ?? r.user?.username;
          const href = r.post
            ? `/post/${r.post.id}`
            : r.comment
              ? `/post/${r.comment.postId}`
              : `/u/${r.user?.username}`;
          return (
            <article key={r.id} className="card space-y-2 p-4">
              <p className="text-sm text-muted">
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-fg">{r.target}</span>{" "}
                by @{author} · reported by @{r.reporter.username} · <RelativeTime date={r.createdAt.toISOString()} />
              </p>
              <p className="text-sm">
                <span className="font-semibold">Reason:</span> {r.reason}
              </p>
              <blockquote className="whitespace-pre-wrap rounded-xl bg-surface-2 p-3 text-sm">
                {r.post?.content || r.comment?.content || r.user?.bio || <em className="text-muted">(no text)</em>}
                {r.post?.imageUrl && <span className="block text-xs text-muted">[has image]</span>}
              </blockquote>
              <div className="flex flex-wrap items-center gap-2">
                <Link href={href} className="btn btn-secondary">
                  View
                </Link>
                <ReportActions reportId={r.id} target={r.target} disableAction={r.user?.role === "ADMIN"} />
              </div>
            </article>
          );
        })}
      </section>

      <section aria-labelledby="banned-heading" className="space-y-3">
        <h2 id="banned-heading" className="text-lg font-semibold">
          Banned users ({banned.length})
        </h2>
        {banned.length > 0 && (
          <ul className="card divide-y divide-border">
            {banned.map((u) => (
              <li key={u.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span>
                  @{u.username} <span className="text-muted">· banned <RelativeTime date={u.bannedAt!.toISOString()} /></span>
                </span>
                <UnbanButton userId={u.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
