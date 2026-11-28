import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import {
  EmptyState,
  ProgressBar,
  SectionLabel,
  Skeleton,
} from "@/components/glass/primitives";
import { SearchBox } from "@/components/discovery/search-box";
import { StoryCard } from "@/components/story/story-card";
import { HomeGoalRing } from "@/components/stats/home-goal-ring";
import { getCurrentUser } from "@/lib/supabase/auth";
import { getMyStats } from "@/lib/queries/stats";
import {
  canReadMature,
  getContinueReading,
  getEditorsPicks,
  getNewStories,
  getReaderGenreSlugs,
  getRecentlyUpdatedStories,
  getStoriesByGenre,
  getTrendingStories,
  type StoryCardItem,
} from "@/lib/queries/stories";

export default function HomePage() {
  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-6xl px-4 pt-5 pb-8 sm:pt-10">
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,.7fr)] lg:items-end">
          <div>
            <SectionLabel>A quieter kind of discovery</SectionLabel>
            <h1 className="mt-3 max-w-3xl font-[family-name:var(--font-playfair)] text-4xl leading-tight font-semibold sm:text-5xl">
              Stories for the hours that belong to you.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--text-muted)] sm:text-base">
              Find a new world, return to a familiar one, and read at your own
              pace.
            </p>
          </div>
          <SearchBox className="w-full" />
        </section>
        <Suspense fallback={<FeedSkeleton />}>
          <HomeFeed />
        </Suspense>
      </main>
    </AppShell>
  );
}

async function HomeFeed() {
  await connection();
  const current = await getCurrentUser();
  const allowMature = canReadMature(current?.profile);
  const [
    continueReading,
    trending,
    newStories,
    updated,
    picks,
    favoriteGenres,
    stats,
  ] = await Promise.all([
    current
      ? getContinueReading(current.user.id, allowMature)
      : Promise.resolve([]),
    getTrendingStories(allowMature, 10),
    getNewStories(allowMature, 10),
    getRecentlyUpdatedStories(allowMature, 10),
    getEditorsPicks(allowMature, 10),
    current ? getReaderGenreSlugs(current.user.id) : Promise.resolve([]),
    current
      ? getMyStats(current.profile?.daily_goal_words ?? 1000).catch(() => null)
      : Promise.resolve(null),
  ]);
  const favoriteRows = await Promise.all(
    favoriteGenres.map(async (genre) => ({
      genre,
      stories: await getStoriesByGenre(genre, allowMature, 10),
    })),
  );
  const displayName =
    current?.profile?.display_name || current?.profile?.username || "reader";

  return (
    <>
      {current ? (
        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <SectionLabel>Welcome back, {displayName}</SectionLabel>
              <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">
                Continue reading
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {stats && <HomeGoalRing stats={stats} />}
              <Link
                href="/library"
                className="min-h-11 rounded-full px-3 py-3 text-sm text-[var(--text-muted)] underline-offset-4 hover:underline"
              >
                Your library
              </Link>
            </div>
          </div>
          {continueReading.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {continueReading.slice(0, 3).map((story) => {
                const resumeHref = story.chapterNumber
                  ? `/read/${story.slug}/${story.chapterNumber}`
                  : `/story/${story.slug}`;
                return (
                  <article
                    key={story.id}
                    className="glass-solid flex min-w-0 gap-4 p-4"
                  >
                    <Link
                      href={resumeHref}
                      className="relative aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-[var(--radius-cover)] border border-white/15"
                    >
                      {story.cover_url ? (
                        <Image
                          src={story.cover_url}
                          alt={`${story.title} cover`}
                          fill
                          sizes="96px"
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <Image
                          src="/covers/generic-cover.svg"
                          alt={`${story.title} cover`}
                          fill
                          sizes="96px"
                        />
                      )}
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col justify-center">
                      <SectionLabel>Pick up where you left off</SectionLabel>
                      <h3 className="mt-2 line-clamp-2 font-[family-name:var(--font-playfair)] text-xl font-semibold">
                        <Link href={`/story/${story.slug}`}>{story.title}</Link>
                      </h3>
                      <p className="mt-1 truncate text-sm text-[var(--text-muted)]">
                        {story.chapterTitle || "Continue your story"}
                      </p>
                      <div className="mt-4">
                        <ProgressBar
                          value={story.progress}
                          label={`${story.progress}% read`}
                        />
                      </div>
                      <Link
                        href={resumeHref}
                        className="mt-4 inline-flex min-h-11 items-center self-start rounded-full bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-4 text-sm font-semibold shadow-[var(--glow-primary)]"
                      >
                        Resume reading
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="Your next chapter is waiting"
              description="Stories you read will be ready here when you return."
              action={
                <Link
                  href="/browse"
                  className="inline-flex min-h-11 items-center rounded-full bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold shadow-[var(--glow-primary)]"
                >
                  Explore stories
                </Link>
              }
            />
          )}
        </section>
      ) : (
        <section className="glass mt-8 flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="max-w-2xl">
            <SectionLabel>Your next favorite is out there</SectionLabel>
            <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold sm:text-3xl">
              Find a story worth staying up for.
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
              Explore an open library of original serial fiction, curated by
              readers and writers.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/browse"
              className="inline-flex min-h-11 items-center rounded-full bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold shadow-[var(--glow-primary)]"
            >
              Explore stories
            </Link>
            <Link
              href="/signup"
              className="glass inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold"
            >
              Join the library
            </Link>
          </div>
        </section>
      )}

      <DiscoverySection
        title="Trending this week"
        eyebrow="Reader favorites"
        href="/browse?sort=popular"
        stories={trending}
        empty="The weekly list is taking shape. Check back soon."
      />
      <DiscoverySection
        title="Newly published"
        eyebrow="Fresh chapters"
        href="/browse?sort=new"
        stories={newStories}
        empty="New stories will appear here as writers publish them."
      />
      <DiscoverySection
        title="Recently updated"
        eyebrow="Latest chapters"
        href="/browse?sort=updated"
        stories={updated}
        empty="There are no recent updates to show just yet."
      />
      <DiscoverySection
        title="Editor's picks"
        eyebrow="Selected with care"
        href="/browse"
        stories={picks}
        empty="Our editors are preparing their first selections."
      />
      {favoriteRows.map(({ genre, stories }) => (
        <DiscoverySection
          key={genre}
          title={genre.replaceAll("-", " ")}
          eyebrow="A genre you follow"
          href={`/browse/${genre}`}
          stories={stories}
          empty="No stories in this genre yet."
        />
      ))}
    </>
  );
}

function FeedSkeleton() {
  return (
    <div aria-label="Loading stories" className="mt-8 space-y-8">
      <Skeleton className="h-48 w-full" />
      {[0, 1, 2].map((section) => (
        <section key={section} className="space-y-4">
          <Skeleton className="h-8 w-56" />
          <div className="flex gap-3 overflow-hidden">
            {[0, 1, 2, 3, 4].map((card) => (
              <Skeleton key={card} className="h-64 w-40 shrink-0" />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function DiscoverySection({
  title,
  eyebrow,
  href,
  stories,
  empty,
}: {
  title: string;
  eyebrow: string;
  href: string;
  stories: StoryCardItem[];
  empty: string;
}) {
  return (
    <section className="mt-9">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <SectionLabel>{eyebrow}</SectionLabel>
          <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold capitalize">
            {title}
          </h2>
        </div>
        <Link
          href={href}
          className="min-h-11 shrink-0 rounded-full px-3 py-3 text-sm text-[var(--text-muted)] underline-offset-4 hover:underline"
        >
          View all
        </Link>
      </div>
      {stories.length ? (
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:gap-4 sm:px-0">
          {stories.map((story) => (
            <StoryCard key={story.id} story={story} compact />
          ))}
        </div>
      ) : (
        <p className="glass-solid rounded-2xl px-5 py-4 text-sm text-[var(--text-muted)]">
          {empty}
        </p>
      )}
    </section>
  );
}
