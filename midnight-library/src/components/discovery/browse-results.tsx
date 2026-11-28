"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StoryGrid } from "@/components/story/story-card";
import type { BrowseFilters, StoryCardItem } from "@/lib/queries/stories";

export function BrowseResults({
  initialStories,
  initialCursor,
  filters,
}: {
  initialStories: StoryCardItem[];
  initialCursor: string | null;
  filters: BrowseFilters;
}) {
  const [stories, setStories] = useState(initialStories);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const marker = useRef<HTMLDivElement>(null);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined) query.set(key, String(value));
  }

  const filtersQuery = query.toString();
  const loadMore = useCallback(async () => {
    if (!cursor || loading) return;
    setLoading(true);
    setError(false);
    try {
      const request = new URLSearchParams(filtersQuery);
      request.set("cursor", cursor);
      const response = await fetch(`/api/browse?${request.toString()}`);
      if (!response.ok) throw new Error("Unable to load more stories");
      const result = (await response.json()) as {
        stories: StoryCardItem[];
        nextCursor: string | null;
      };
      setStories((current) => [...current, ...result.stories]);
      setCursor(result.nextCursor);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [cursor, filtersQuery, loading]);

  useEffect(() => {
    const target = marker.current;
    if (!target || !cursor) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMore();
      },
      { rootMargin: "500px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [cursor, loadMore]);

  return (
    <>
      <StoryGrid stories={stories} />
      {stories.length === 0 && (
        <div className="glass-solid mt-5 rounded-[var(--radius-card)] p-8 text-center">
          <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-semibold">
            No stories found yet
          </h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Try a different genre or ease one of the filters.
          </p>
        </div>
      )}
      {cursor && (
        <div ref={marker} className="mt-8 flex min-h-16 justify-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={loading}
            className="glass min-h-11 rounded-full px-6 text-sm font-medium hover:bg-white/10 disabled:opacity-60"
          >
            {loading ? "Finding more stories…" : "Load more stories"}
          </button>
        </div>
      )}
      {error && (
        <p role="status" className="mt-3 text-center text-sm text-[var(--text-muted)]">
          Stories could not be loaded. Please try again.
        </p>
      )}
    </>
  );
}
