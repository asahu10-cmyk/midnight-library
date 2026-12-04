import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { SearchBox } from "@/components/discovery/search-box";
import { EmptyState, SectionLabel, Skeleton } from "@/components/glass/primitives";
import { StoryGrid } from "@/components/story/story-card";
import { canReadMature, searchStoriesWithMetadata } from "@/lib/queries/stories";
import { getCurrentUser } from "@/lib/supabase/auth";
import { aiConfig } from "@/lib/ai/config";

type Props = { searchParams: Promise<{ q?: string; smart?: string }> };

export default function SearchPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchContent({ searchParams }: Props) {
  await connection();
  const [{ q = "", smart: smartParam }, current] = await Promise.all([searchParams, getCurrentUser()]);
  const query = q.trim().slice(0, 100);
  const smart = aiConfig.enabled && smartParam !== "0";
  const searchResult = query.length >= 2
    ? await searchStoriesWithMetadata(query, canReadMature(current?.profile), smart)
    : { stories: [], matchedByMeaning: false, semanticUnavailable: false };
  const stories = searchResult.stories;
  const tags = [...new Set(stories.flatMap((story) => story.tags))].slice(0, 10);

  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-6xl px-4 pb-10 pt-5 sm:pt-10">
        <div className="mx-auto max-w-3xl">
          <SectionLabel>Search the library</SectionLabel>
          <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold sm:text-5xl">
            Find a story
          </h1>
          <SearchBox key={`${query}:${smart}`} initialValue={query} smart={aiConfig.enabled ? smart : undefined} className="mt-6" />
        </div>

        {aiConfig.enabled && query.length >= 2 && (
          <nav className="mx-auto mt-5 flex max-w-3xl items-center gap-2" aria-label="Search mode">
            <Link
              href={`/search?q=${encodeURIComponent(query)}&smart=0`}
              aria-current={!smart ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm transition ${!smart ? "border-[var(--violet)] bg-[rgba(164,123,255,.2)] text-white" : "border-[var(--glass-border)] bg-white/5 text-[var(--text-muted)] hover:bg-white/10"}`}
            >
              Keywords
            </Link>
            <Link
              href={`/search?q=${encodeURIComponent(query)}`}
              aria-current={smart ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm transition ${smart ? "border-[var(--violet)] bg-[rgba(164,123,255,.2)] text-white" : "border-[var(--glass-border)] bg-white/5 text-[var(--text-muted)] hover:bg-white/10"}`}
            >
              Smart search
            </Link>
          </nav>
        )}

        {searchResult.semanticUnavailable && (
          <p className="mx-auto mt-4 max-w-3xl text-sm text-[var(--text-muted)]" role="status">
            Meaning-based search is temporarily unavailable; showing keyword matches.
          </p>
        )}

        {query.length < 2 ? (
          <div className="mx-auto mt-8 max-w-3xl">
            <EmptyState
              title="What would you like to read?"
              description="Search story titles, author names, or a favorite tag."
              action={
                <Link
                  href="/browse"
                  className="inline-flex min-h-11 items-center rounded-full bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold"
                >
                  Browse genres
                </Link>
              }
            />
          </div>
        ) : stories.length ? (
          <section className="mt-9">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <SectionLabel>Stories and authors</SectionLabel>
                <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">
                  Results for “{query}”
                </h2>
              </div>
              <p className="text-sm text-[var(--text-muted)]">
                {stories.length} {stories.length === 1 ? "result" : "results"}
                {searchResult.matchedByMeaning && (
                  <span className="ml-3 text-[var(--text-soft)]">· Matched by meaning</span>
                )}
              </p>
            </div>
            {tags.length > 0 && (
              <div className="mb-5 flex flex-wrap gap-2" aria-label="Related tags">
                {tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/browse?tag=${encodeURIComponent(tag)}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-[var(--glass-border)] bg-white/5 px-4 text-sm hover:bg-white/10"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            )}
            <StoryGrid stories={stories} />
          </section>
        ) : (
          <div className="mx-auto mt-8 max-w-3xl">
            <EmptyState
              title="No matching stories"
              description={`We could not find a story or author matching “${query}”. Try another title, author, or tag.`}
              action={
                <Link
                  href="/browse"
                  className="inline-flex min-h-11 items-center rounded-full bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold"
                >
                  Browse the library
                </Link>
              }
            />
          </div>
        )}
      </main>
    </AppShell>
  );
}

function SearchSkeleton() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10" aria-label="Searching stories">
      <Skeleton className="mx-auto h-52 max-w-3xl" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-72" />)}
      </div>
    </main>
  );
}
