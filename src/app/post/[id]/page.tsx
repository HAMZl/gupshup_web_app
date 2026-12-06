import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getComments, getPost } from "@/lib/queries";
import { PostCard } from "@/components/PostCard";
import { CommentComposer } from "@/components/CommentComposer";
import { CommentItem } from "@/components/CommentItem";
import { VerifyBanner } from "@/components/VerifyBanner";
import { ArrowLeftIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Post" };

export default async function PostPage({ params }: PageProps<"/post/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const [post, comments] = await Promise.all([getPost(user.id, id), getComments(user.id, id)]);
  if (!post) notFound();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link href="/" className="icon-btn" aria-label="Back to feed">
          <ArrowLeftIcon />
        </Link>
        <h1 className="text-lg font-bold">Post</h1>
      </div>
      <PostCard post={post} detail />
      {user.emailVerified ? (
        <CommentComposer postId={post.id} user={user} />
      ) : (
        <VerifyBanner text="Verify your email to join the conversation." />
      )}
      <section aria-labelledby="comments-heading" className="card">
        <h2 id="comments-heading" className="border-b border-border px-4 py-3 font-semibold">
          {comments.length} comment{comments.length === 1 ? "" : "s"}
        </h2>
        {comments.length === 0 ? (
          <p className="px-4 py-6 text-center text-muted">No comments yet. Be the first!</p>
        ) : (
          <ul className="divide-y divide-border">
            {comments.map((c) => (
              <CommentItem key={c.id} comment={c} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
