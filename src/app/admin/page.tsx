import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { db } from "@/lib/db";
import { canBan, canSetRole, ROLE_LABEL } from "@/lib/permissions";
import type { Prisma } from "@/generated/prisma/client";
import { RelativeTime } from "@/components/RelativeTime";
import { ModerationSearch } from "@/components/ModerationSearch";
import {
  RemoveRoleButton,
  ReportActions,
  TeamForm,
  UnbanButton,
} from "@/components/AdminActions";

export const metadata: Metadata = { title: "Moderation" };

const TABS = [
  { id: "reports", label: "Open reports" },
  { id: "history", label: "History" },
  { id: "banned", label: "Banned" },
  { id: "team", label: "Team" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const TYPES = [
  { id: "all", label: "All" },
  { id: "POST", label: "Posts" },
  { id: "COMMENT", label: "Comments" },
  { id: "USER", label: "Users" },
] as const;
type TypeFilter = (typeof TYPES)[number]["id"];

const LIMIT = 100;

const contains = (q: string) => ({ contains: q, mode: "insensitive" as const });

/** Reports matching the search in their reason, content, reporter, author or reported user. */
function reportWhere(
  q: string,
  type: TypeFilter,
  open: boolean,
): Prisma.ReportWhereInput {
  return {
    status: open ? "OPEN" : { in: ["DISMISSED", "ACTIONED"] },
    ...(type !== "all" ? { target: type } : {}),
    ...(q
      ? {
          OR: [
            { reason: contains(q) },
            { reporter: { username: contains(q) } },
            { post: { content: contains(q) } },
            { post: { author: { username: contains(q) } } },
            { comment: { content: contains(q) } },
            { comment: { author: { username: contains(q) } } },
            { user: { username: contains(q) } },
          ],
        }
      : {}),
  };
}

const reportInclude = {
  reporter: { select: { username: true } },
  post: {
    select: {
      id: true,
      content: true,
      imageUrl: true,
      author: { select: { username: true } },
    },
  },
  comment: {
    select: {
      content: true,
      postId: true,
      author: { select: { username: true } },
    },
  },
  user: { select: { id: true, username: true, bio: true, role: true } },
} satisfies Prisma.ReportInclude;

type ReportRow = Prisma.ReportGetPayload<{ include: typeof reportInclude }>;

function href(tab: Tab, extra: Record<string, string | undefined> = {}) {
  const p = new URLSearchParams({ tab });
  for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
  return `/admin?${p}`;
}

export default async function ModerationPage({
  searchParams,
}: PageProps<"/admin">) {
  const me = await requireStaff();
  const sp = await searchParams;
  const tab: Tab = TABS.some((t) => t.id === sp.tab)
    ? (sp.tab as Tab)
    : "reports";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const type: TypeFilter = TYPES.some((t) => t.id === sp.type)
    ? (sp.type as TypeFilter)
    : "all";

  // Unfiltered counts for the tab labels.
  const [openCount, historyCount, bannedCount, teamCount] = await Promise.all([
    db.report.count({ where: { status: "OPEN" } }),
    db.report.count({ where: { status: { in: ["DISMISSED", "ACTIONED"] } } }),
    db.user.count({ where: { bannedAt: { not: null } } }),
    db.user.count({ where: { role: { in: ["ADMIN", "MODERATOR"] } } }),
  ]);
  const counts: Record<Tab, number> = {
    reports: openCount,
    history: historyCount,
    banned: bannedCount,
    team: teamCount,
  };

  const placeholder: Record<Tab, string> = {
    reports: "Search by content, reason, reporter or author",
    history: "Search by content, reason, reporter, author or moderator",
    banned: "Search by username or reason",
    team: "Search by username",
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl">Moderation</h1>
        <p className="mt-1 text-sm text-muted">
          You&apos;re signed in as {me.role === "ADMIN" ? "an" : "a"}{" "}
          {ROLE_LABEL[me.role].toLowerCase()}.
        </p>
      </div>

      <nav
        aria-label="Moderation sections"
        className="-mx-1 overflow-x-auto px-1"
      >
        <ul className="flex min-w-max gap-1 rounded-full border border-border bg-surface p-1">
          {TABS.map((t) => (
            <li key={t.id} className="flex-1">
              <Link
                href={href(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  tab === t.id
                    ? "bg-brand text-brand-fg"
                    : "text-muted hover:text-fg"
                }`}
              >
                {t.label}
                <span
                  className={`rounded-full px-1.5 text-xs tabular-nums ${
                    tab === t.id ? "bg-brand-fg/20" : "bg-surface-2"
                  }`}
                >
                  {counts[t.id]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <ModerationSearch
        key={tab}
        placeholder={placeholder[tab]}
        label={`Search ${TABS.find((t) => t.id === tab)!.label}`}
      />

      {(tab === "reports" || tab === "history") && (
        <div
          role="group"
          aria-label="Filter by type"
          className="flex flex-wrap gap-2"
        >
          {TYPES.map((t) => (
            <Link
              key={t.id}
              href={href(tab, { q, type: t.id === "all" ? undefined : t.id })}
              aria-current={type === t.id ? "true" : undefined}
              className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                type === t.id
                  ? "border-brand bg-brand-soft font-semibold text-brand"
                  : "border-border text-muted hover:text-fg"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
      )}

      {tab === "reports" && <OpenReports me={me} q={q} type={type} />}
      {tab === "history" && <History q={q} type={type} />}
      {tab === "banned" && <Banned q={q} />}
      {tab === "team" && <Team me={me} q={q} />}
    </div>
  );
}

function Empty({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <p className="card p-6 text-center text-muted">
      {q ? (
        <>
          Nothing matches &ldquo;<span className="text-fg">{q}</span>&rdquo;.
        </>
      ) : (
        children
      )}
    </p>
  );
}

function Results({ count, q }: { count: number; q: string }) {
  return (
    <p className="text-sm text-muted" aria-live="polite">
      {count >= LIMIT
        ? `Showing the first ${LIMIT}`
        : `${count} result${count === 1 ? "" : "s"}`}
      {q && <> for &ldquo;{q}&rdquo;</>}
    </p>
  );
}

function ReportCard({
  r,
  children,
}: {
  r: ReportRow;
  children?: React.ReactNode;
}) {
  const author =
    r.post?.author.username ?? r.comment?.author.username ?? r.user?.username;
  return (
    <article className="card space-y-2 p-4">
      <p className="text-sm text-muted">
        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold text-fg">
          {r.target}
        </span>{" "}
        by @{author} · reported by @{r.reporter.username} ·{" "}
        <RelativeTime date={r.createdAt.toISOString()} />
      </p>
      <p className="text-sm">
        <span className="font-semibold">Reason:</span> {r.reason}
      </p>
      <blockquote className="whitespace-pre-wrap rounded-xl bg-surface-2 p-3 text-sm">
        {r.post?.content || r.comment?.content || r.user?.bio || (
          <em className="text-muted">
            {r.target === "USER" ? "(no bio)" : "(content was removed)"}
          </em>
        )}
        {r.post?.imageUrl && (
          <span className="block text-xs text-muted">[has image]</span>
        )}
      </blockquote>
      {children}
    </article>
  );
}

async function OpenReports({
  me,
  q,
  type,
}: {
  me: Awaited<ReturnType<typeof requireStaff>>;
  q: string;
  type: TypeFilter;
}) {
  const reports = await db.report.findMany({
    where: reportWhere(q, type, true),
    include: reportInclude,
    orderBy: { createdAt: "asc" },
    take: LIMIT,
  });
  if (!reports.length) return <Empty q={q}>The queue is empty. 🎉</Empty>;
  return (
    <section aria-label="Open reports" className="space-y-3">
      <Results count={reports.length} q={q} />
      {reports.map((r) => {
        const link = r.post
          ? `/post/${r.post.id}`
          : r.comment
            ? `/post/${r.comment.postId}`
            : `/u/${r.user?.username}`;
        return (
          <ReportCard key={r.id} r={r}>
            <div className="flex flex-wrap items-center gap-2">
              <Link href={link} className="btn btn-secondary">
                View
              </Link>
              <ReportActions
                reportId={r.id}
                target={r.target}
                reason={r.reason}
                user={
                  r.user
                    ? {
                        id: r.user.id,
                        username: r.user.username,
                        canBan: canBan(me, r.user),
                      }
                    : undefined
                }
              />
            </div>
          </ReportCard>
        );
      })}
    </section>
  );
}

async function History({ q, type }: { q: string; type: TypeFilter }) {
  // Also match the moderator who resolved the report.
  const resolverIds = q
    ? (
        await db.user.findMany({
          where: { username: contains(q) },
          select: { id: true },
          take: 50,
        })
      ).map((u) => u.id)
    : [];
  const base = reportWhere(q, type, false);
  const where: Prisma.ReportWhereInput =
    q && resolverIds.length
      ? {
          ...base,
          OR: [...(base.OR ?? []), { resolvedById: { in: resolverIds } }],
        }
      : base;

  const reports = await db.report.findMany({
    where,
    include: reportInclude,
    orderBy: { resolvedAt: "desc" },
    take: LIMIT,
  });
  if (!reports.length) return <Empty q={q}>No resolved reports yet.</Empty>;

  const resolvers = new Map(
    (
      await db.user.findMany({
        where: {
          id: {
            in: [
              ...new Set(
                reports
                  .map((r) => r.resolvedById)
                  .filter((x): x is string => !!x),
              ),
            ],
          },
        },
        select: { id: true, username: true },
      })
    ).map((u) => [u.id, u.username]),
  );

  return (
    <section aria-label="Resolved reports" className="space-y-3">
      <Results count={reports.length} q={q} />
      {reports.map((r) => (
        <ReportCard key={r.id} r={r}>
          <p className="text-sm">
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                r.status === "ACTIONED"
                  ? "bg-danger/10 text-danger"
                  : "bg-surface-2 text-muted"
              }`}
            >
              {r.status === "ACTIONED" ? "Action taken" : "Dismissed"}
            </span>{" "}
            <span className="text-muted">
              {r.resolvedById && resolvers.get(r.resolvedById) && (
                <>by @{resolvers.get(r.resolvedById)} </>
              )}
              {r.resolvedAt && (
                <RelativeTime date={r.resolvedAt.toISOString()} />
              )}
            </span>
          </p>
        </ReportCard>
      ))}
    </section>
  );
}

async function Banned({ q }: { q: string }) {
  const banned = await db.user.findMany({
    where: {
      bannedAt: { not: null },
      ...(q
        ? { OR: [{ username: contains(q) }, { bannedReason: contains(q) }] }
        : {}),
    },
    select: {
      id: true,
      username: true,
      bannedAt: true,
      bannedReason: true,
      bannedBy: { select: { username: true } },
    },
    orderBy: { bannedAt: "desc" },
    take: LIMIT,
  });
  if (!banned.length) return <Empty q={q}>Nobody is banned.</Empty>;
  return (
    <section aria-label="Banned users" className="space-y-3">
      <Results count={banned.length} q={q} />
      <ul className="card divide-y divide-border">
        {banned.map((u) => (
          <li
            key={u.id}
            className="flex items-start justify-between gap-3 px-4 py-3 text-sm"
          >
            <div className="min-w-0">
              <p>
                @{u.username}{" "}
                <span className="text-muted">
                  · banned <RelativeTime date={u.bannedAt!.toISOString()} />
                  {u.bannedBy && ` by @${u.bannedBy.username}`}
                </span>
              </p>
              {u.bannedReason && (
                <p className="mt-0.5 text-muted">Reason: {u.bannedReason}</p>
              )}
            </div>
            <UnbanButton userId={u.id} username={u.username} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Team({
  me,
  q,
}: {
  me: Awaited<ReturnType<typeof requireStaff>>;
  q: string;
}) {
  const team = await db.user.findMany({
    where: {
      role: { in: ["ADMIN", "MODERATOR"] },
      ...(q ? { username: contains(q) } : {}),
    },
    select: { id: true, username: true, role: true },
    orderBy: [{ role: "asc" }, { username: "asc" }],
    take: LIMIT,
  });
  return (
    <section aria-label="Moderation team" className="space-y-3">
      <p className="text-sm text-muted">
        Moderators review reports, remove posts and comments, and ban members.
        Admins can also ban moderators and manage the team.
      </p>
      {me.role === "ADMIN" && <TeamForm />}
      {team.length === 0 ? (
        <Empty q={q}>No moderators yet.</Empty>
      ) : (
        <>
          <Results count={team.length} q={q} />
          <ul className="card divide-y divide-border">
            {team.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <span>
                  <Link
                    href={`/u/${t.username}`}
                    className="font-semibold hover:underline"
                  >
                    @{t.username}
                  </Link>{" "}
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold">
                    {ROLE_LABEL[t.role]}
                  </span>
                  {t.id === me.id && <span className="text-muted"> (you)</span>}
                </span>
                {canSetRole(me, t.id) && (
                  <RemoveRoleButton username={t.username} />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
