"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FeedPage, PostView } from "@/lib/types";
import { PostCard } from "./PostCard";

/** Server-rendered first page, then cursor-paginated infinite scroll via /api/feed. */
export function Feed({
  initial,
  query,
  isAdmin,
  emptyMessage,
}: {
  initial: FeedPage;
  query: Record<string, string>;
  isAdmin: boolean;
  emptyMessage: string;
}) {
  const [posts, setPosts] = useState<PostView[]>(initial.posts);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  // A fresh server render (e.g. after posting) replaces the list.
  const [prevInitial, setPrevInitial] = useState(initial);
  if (initial !== prevInitial) {
    setPrevInitial(initial);
    setPosts(initial.posts);
    setCursor(initial.nextCursor);
  }

  const loadMore = useCallback(async () => {
    if (!cursor || loading) return;
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({ ...query, cursor });
      const res = await fetch(`/api/feed?${params}`);
      if (!res.ok) throw new Error();
      const page: FeedPage = await res.json();
      setPosts((p) => {
        const seen = new Set(p.map((x) => x.id));
        return [...p, ...page.posts.filter((x) => !seen.has(x.id))];
      });
      setCursor(page.nextCursor);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [cursor, loading, query]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !cursor || error) return;
    const obs = new IntersectionObserver((e) => e[0].isIntersecting && loadMore(), { rootMargin: "600px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [cursor, error, loadMore]);

  if (posts.length === 0) {
    return <p className="card p-8 text-center text-muted">{emptyMessage}</p>;
  }

  return (
    <div className="space-y-3">
      <h2 className="sr-only">Posts</h2>
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          isAdmin={isAdmin}
          onDeleted={(id) => setPosts((p) => p.filter((x) => x.id !== id))}
        />
      ))}
      <div ref={sentinel} aria-live="polite" className="py-4 text-center text-sm text-muted">
        {loading && "Loading more posts…"}
        {error && (
          <button type="button" className="btn btn-secondary" onClick={loadMore}>
            Couldn&apos;t load more. Retry
          </button>
        )}
        {!cursor && posts.length > 5 && "You're all caught up ✨"}
      </div>
      {cursor && !loading && !error && (
        <div className="text-center">
          <button type="button" className="btn btn-secondary" onClick={loadMore}>
            Load more
          </button>
        </div>
      )}
    </div>
  );
}
