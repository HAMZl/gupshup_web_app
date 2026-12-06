import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { canBan, canSetRole, ROLE_LABEL } from "@/lib/permissions";
import { RelativeTime } from "@/components/RelativeTime";
import { RemoveRoleButton, ReportActions, TeamForm, UnbanButton } from "@/components/AdminActions";

export const metadata: Metadata = { title: "Moderation" };

export default async function ModerationPage() {
  const me = await requireStaff();
  const isAdmin = me.role === "ADMIN";
  const [reports, banned, team] = await Promise.all([
    db.report.findMany({
      where: { status: "OPEN" },
      include: {
        reporter: { select: { username: true } },
        post: { select: { id: true, content: true, imageUrl: true, author: { select: { username: true } } } },
        comment: { select: { content: true, postId: true, author: { select: { username: true } } } },
        user: { select: { id: true, username: true, bio: true, role: true } },
      },
      orderBy: { createdAt: "asc" },
      take: 100,
    }),
    db.user.findMany({
      where: { bannedAt: { not: null } },
      select: { id: true, username: true, bannedAt: true, bannedReason: true, bannedBy: { select: { username: true } } },
      orderBy: { bannedAt: "desc" },
    }),
    db.user.findMany({
      where: { role: { in: ["ADMIN", "MODERATOR"] } },
      select: { id: true, username: true, role: true },
      orderBy: [{ role: "asc" }, { username: "asc" }],
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl">Moderation</h1>
        <p className="mt-1 text-sm text-muted">
          You&apos;re signed in as a {ROLE_LABEL[me.role].toLowerCase()}. Reports are reviewed oldest first.
        </p>
      </div>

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
                <ReportActions
                  reportId={r.id}
                  target={r.target}
                  reason={r.reason}
                  user={r.user ? { id: r.user.id, username: r.user.username, canBan: canBan(me, r.user) } : undefined}
                />
              </div>
            </article>
          );
        })}
      </section>

      <section aria-labelledby="banned-heading" className="space-y-3">
        <h2 id="banned-heading" className="text-lg font-semibold">
          Banned users ({banned.length})
        </h2>
        {banned.length === 0 ? (
          <p className="text-sm text-muted">Nobody is banned.</p>
        ) : (
          <ul className="card divide-y divide-border">
            {banned.map((u) => (
              <li key={u.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p>
                    @{u.username}{" "}
                    <span className="text-muted">
                      · banned <RelativeTime date={u.bannedAt!.toISOString()} />
                      {u.bannedBy && ` by @${u.bannedBy.username}`}
                    </span>
                  </p>
                  {u.bannedReason && <p className="mt-0.5 text-muted">Reason: {u.bannedReason}</p>}
                </div>
                <UnbanButton userId={u.id} username={u.username} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="team-heading" className="space-y-3">
        <div>
          <h2 id="team-heading" className="text-lg font-semibold">
            Moderation team ({team.length})
          </h2>
          <p className="text-sm text-muted">
            Moderators review reports, remove posts and comments, and ban members. Admins can also ban moderators and
            manage the team.
          </p>
        </div>
        <ul className="card divide-y divide-border">
          {team.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span>
                <Link href={`/u/${t.username}`} className="font-semibold hover:underline">
                  @{t.username}
                </Link>{" "}
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold">{ROLE_LABEL[t.role]}</span>
                {t.id === me.id && <span className="text-muted"> (you)</span>}
              </span>
              {canSetRole(me, t.id) && <RemoveRoleButton username={t.username} />}
            </li>
          ))}
        </ul>
        {isAdmin && <TeamForm />}
      </section>
    </div>
  );
}
