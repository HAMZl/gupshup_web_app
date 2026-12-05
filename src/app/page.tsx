import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getFeed } from "@/lib/queries";
import { PostComposer } from "@/components/PostComposer";
import { Feed } from "@/components/Feed";
import { VerifyBanner } from "@/components/VerifyBanner";

export default async function Home({ searchParams }: PageProps<"/">) {
  const user = await getCurrentUser();
  if (!user) return <Landing />;

  const tab = (await searchParams).tab === "following" ? "following" : "everyone";
  const initial = await getFeed(user.id, { kind: tab });

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Home feed</h1>
      {!user.emailVerified && <VerifyBanner />}
      <PostComposer user={user} />
      <nav aria-label="Feed" className="flex gap-1 rounded-full border border-border bg-surface p-1">
        {(["everyone", "following"] as const).map((t) => (
          <Link
            key={t}
            href={t === "everyone" ? "/" : "/?tab=following"}
            aria-current={tab === t ? "page" : undefined}
            className={`flex-1 rounded-full py-2 text-center text-sm font-semibold transition-colors ${
              tab === t ? "bg-brand text-brand-fg" : "text-muted hover:text-fg"
            }`}
          >
            {t === "everyone" ? "Everyone" : "Following"}
          </Link>
        ))}
      </nav>
      <Feed
        initial={initial}
        query={{ tab }}
        isAdmin={user.role === "ADMIN"}
        emptyMessage={
          tab === "following"
            ? "Posts from people you follow show up here. Find someone interesting and follow them!"
            : "No posts yet. Start the gupshup!"
        }
      />
    </div>
  );
}

function Landing() {
  return (
    <div className="py-10 text-center sm:py-16">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">
        Let&apos;s have some <span className="text-brand">gupshup</span>.
      </h1>
      <p className="mx-auto mt-5 max-w-xl text-lg text-muted">
        GupShup is an open, friendly social space for people of every background. Share posts and memes,
        celebrate each other&apos;s cultures, and keep the banter kind.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/register" className="btn btn-primary px-6 py-3 text-base">
          Join GupShup
        </Link>
        <Link href="/signin" className="btn btn-secondary px-6 py-3 text-base">
          Sign in
        </Link>
      </div>
      <ul className="mx-auto mt-14 grid max-w-2xl gap-4 text-left sm:grid-cols-3">
        {[
          ["Everything's public", "No private DMs. Every post and comment happens in the open, which keeps things kind."],
          ["Memes welcome", "Share images, spread some laughter and join the banter."],
          ["Moderated", "Report anything hateful. Moderators review every report."],
        ].map(([title, body]) => (
          <li key={title} className="card p-4">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted">{body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
