import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getFeed, getProfile } from "@/lib/queries";
import { ArchAvatar, displayName } from "@/components/Avatar";
import { Feed } from "@/components/Feed";
import { FollowCounts, ProfileActions } from "@/components/ProfileActions";
import { canBan, isStaff, ROLE_LABEL } from "@/lib/permissions";

export async function generateMetadata({ params }: PageProps<"/u/[username]">): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${username}` };
}

export default async function ProfilePage({ params }: PageProps<"/u/[username]">) {
  const { username } = await params;
  const user = await requireUser();
  const profile = await getProfile(user.id, username);
  if (!profile) notFound();
  const initial = await getFeed(user.id, { kind: "user", userId: profile.id });
  const joined = profile.createdAt.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div className="space-y-4">
      <section className="card overflow-hidden" aria-labelledby="profile-name">
        <div className="relative h-24 bg-brand-soft" aria-hidden="true">
          <div className="jaali-band absolute inset-0 opacity-25" />
        </div>
        <div className="px-5 pb-5">
          <div className="-mt-14 flex items-end justify-between gap-4">
            <ArchAvatar user={profile} />
            {profile.isMe ? (
              <Link href="/settings" className="btn btn-secondary">
                Edit profile
              </Link>
            ) : null}
          </div>
          <h1 id="profile-name" className="mt-3 text-2xl font-bold">
            {displayName(profile)}
          </h1>
          <p className="text-muted">
            @{profile.username}
            {isStaff(profile.role) && (
              <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">
                {ROLE_LABEL[profile.role]}
              </span>
            )}
          </p>
          {profile.bio && <p className="mt-3 whitespace-pre-wrap">{profile.bio}</p>}
          <p className="mt-2 text-sm text-muted">
            Joined {joined} · {profile.postCount} post{profile.postCount === 1 ? "" : "s"}
          </p>
          {profile.isMe ? (
            <FollowCounts followers={profile.followerCount} following={profile.followingCount} />
          ) : (
            <div className="mt-4">
              <ProfileActions
                userId={profile.id}
                username={profile.username}
                following={profile.followedByMe}
                followerCount={profile.followerCount}
                followingCount={profile.followingCount}
                canBan={canBan(user, profile)}
              />
            </div>
          )}
        </div>
      </section>
      <Feed
        initial={initial}
        query={{ userId: profile.id }}
        emptyMessage={profile.isMe ? "You haven't posted yet." : `@${profile.username} hasn't posted yet.`}
      />
    </div>
  );
}
