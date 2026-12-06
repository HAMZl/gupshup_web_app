import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getFeed } from "@/lib/queries";
import { PostComposer } from "@/components/PostComposer";
import { Feed } from "@/components/Feed";
import { VerifyBanner } from "@/components/VerifyBanner";
import { ArchFrame, OrnamentDivider, Star, Urdu } from "@/components/ornaments";

export default async function Home({ searchParams }: PageProps<"/">) {
  const user = await getCurrentUser();
  if (!user) return <Landing />;

  const tab = (await searchParams).tab === "following" ? "following" : "everyone";
  const initial = await getFeed(user.id, { kind: tab });

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Home feed</h1>
      {user.emailVerified ? (
        <PostComposer user={user} />
      ) : (
        <VerifyBanner text="Verify your email to start posting, commenting, liking and following. Check your inbox for the link we sent." />
      )}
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
        emptyMessage={
          tab === "following"
            ? "Posts from people you follow show up here. Find someone interesting and follow them!"
            : "Abhi khamoshi hai. It's quiet for now, so start the gupshup!"
        }
      />
    </div>
  );
}

function Landing() {
  return (
    <div className="py-6 sm:py-10">
      <div className="grid items-center gap-10 sm:grid-cols-[1fr_15rem]">
        <div className="text-center sm:text-left">
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Let&apos;s have some <span className="text-brand">gupshup</span>.
          </h1>
          <Urdu as="p" className="mt-3 text-2xl text-accent">
            آؤ گپ شپ کریں
          </Urdu>
          <p className="text-sm text-muted">
            <span className="italic">Aao gupshup karein</span>: let&apos;s have a friendly chat
          </p>
          <p className="mx-auto mt-5 max-w-md text-lg text-muted sm:mx-0">
            An open, friendly space for people of every background. Share posts and photos, celebrate each
            other&apos;s cultures, and keep the banter kind.
          </p>
          <div className="mt-8 flex justify-center gap-3 sm:justify-start">
            <Link href="/register" className="btn btn-primary px-6 py-3 text-base">
              Join GupShup
            </Link>
            <Link href="/signin" className="btn btn-secondary px-6 py-3 text-base">
              Sign in
            </Link>
          </div>
        </div>
        <ArchFrame className="mx-auto aspect-[96/112] w-52 sm:w-60">
          <Urdu className="whitespace-nowrap text-[2.75rem] text-brand sm:text-5xl">گپ شپ</Urdu>
          <span className="mt-1 font-display text-sm tracking-[0.3em] text-muted uppercase">GupShup</span>
        </ArchFrame>
      </div>

      <OrnamentDivider className="mx-auto mt-14 max-w-sm" />

      <ul className="mt-10 grid gap-4 text-left sm:grid-cols-3">
        {[
          ["Everything's public", "No private DMs. Every post and comment happens in the open, which keeps things kind."],
          ["Share your culture", "Post photos and stories about food, festivals, family and the moments that make you smile."],
          ["Moderated", "Report anything hateful. Moderators review every report."],
        ].map(([title, body]) => (
          <li key={title} className="card p-5">
            <Star className="h-4 w-4 text-accent" />
            <h2 className="mt-3 font-display text-lg font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted">{body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
