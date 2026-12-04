import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import {
  Avatar,
  BookCover,
  EmptyState,
  SectionLabel,
} from "@/components/glass/primitives";
import { StoryCard } from "@/components/story/story-card";
import { ReviewForm, StoryActions } from "@/components/story/story-page-actions";
import { canReadMature, getSemanticSimilarStories, getStoriesByGenre, getStoriesByTag } from "@/lib/queries/stories";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { aiConfig } from "@/lib/ai/config";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string | string[]; page?: string | string[]; sort?: string | string[] }>;
};

const CHAPTERS_PER_PAGE = 20;

export const instant = false;

async function loadStory(slug: string) {
  const supabase = await createClient();
  const { data: story, error } = await supabase
    .from("stories")
    .select("id,title,slug,blurb,cover_url,author_id,status,maturity,tags,is_published,is_hidden,is_featured,view_count,vote_count,follower_count,chapter_count,word_count,rating_avg,rating_count,published_at,last_chapter_at,updated_at")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error("The story could not be loaded.");
  if (!story) return null;

  const [{ data: author, error: authorError }, { data: genreJoins, error: genreError }] =
    await Promise.all([
      supabase.from("profiles").select("id,username,display_name,avatar_url,bio").eq("id", story.author_id).maybeSingle(),
      supabase.from("story_genres").select("genre_id").eq("story_id", story.id),
    ]);
  if (authorError || genreError) throw new Error("Story details could not be loaded.");

  const genreIds = (genreJoins ?? []).map((join) => join.genre_id);
  const { data: genres, error: genresError } = genreIds.length
    ? await supabase.from("genres").select("id,slug,name").in("id", genreIds).order("name")
    : { data: [], error: null };
  if (genresError) throw new Error("Story genres could not be loaded.");
  return { ...story, author, genres: genres ?? [] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [{ data: story, error }, current] = await Promise.all([
    (async () => {
      const supabase = await createClient();
      return supabase
        .from("stories")
        .select("title,slug,blurb,cover_url,maturity")
        .eq("slug", slug)
        .maybeSingle();
    })(),
    getCurrentUser(),
  ]);
  if (error || !story) return { title: "Story not found | Midnight Library" };

  const visibleMature = story.maturity !== "mature" || canReadMature(current?.profile);
  if (!visibleMature) {
    return {
      title: "Mature story | Midnight Library",
      description: "Confirm your age in your account settings to view mature stories.",
      robots: { index: false, follow: false },
    };
  }
  const title = `${story.title} | Midnight Library`;
  const description = story.blurb?.slice(0, 200) || `Read ${story.title} on Midnight Library.`;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const storyUrl = new URL(`/story/${story.slug}`, siteUrl).toString();
  const coverImage = story.cover_url || new URL("/covers/generic-cover.svg", siteUrl).toString();
  return {
    title,
    description,
    alternates: { canonical: storyUrl },
    openGraph: {
      type: "website",
      title,
      description,
      url: storyUrl,
      images: [{ url: coverImage, alt: `${story.title} cover` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [coverImage],
    },
  };
}

export default async function StoryPage({ params, searchParams }: Props) {
  await connection();
  const [{ slug }, query, current] = await Promise.all([params, searchParams, getCurrentUser()]);
  const story = await loadStory(slug);
  if (!story) notFound();

  const userId = current?.user.id;
  const isAuthor = story.author_id === userId;
  const isStaff = current?.profile?.role === "admin" || current?.profile?.role === "moderator";
  const mayPreview = isAuthor || isStaff;
  const canView = story.maturity !== "mature" || canReadMature(current?.profile);
  const tags = story.tags as string[];
  if (!canView) {
    return (
      <AppShell mobileNavMode="flow">
        <main className="page-enter mx-auto max-w-3xl px-4 py-10 sm:py-16">
          <section className="glass p-6 text-center sm:p-10">
            <SectionLabel>Reader discretion</SectionLabel>
            <h1 className="mt-3 font-[family-name:var(--font-playfair)] text-3xl font-semibold">This story is for adults</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
              Mature stories are available to readers aged 18 or older who have confirmed their age and enabled mature content.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {current ? (
                <Link className="inline-flex min-h-11 items-center rounded-full bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold shadow-[var(--glow-primary)]" href="/settings">
                  Review your age settings
                </Link>
              ) : (
                <Link className="inline-flex min-h-11 items-center rounded-full bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold shadow-[var(--glow-primary)]" href="/login">
                  Sign in to continue
                </Link>
              )}
              <Link className="glass inline-flex min-h-11 items-center rounded-full px-5 text-sm" href="/browse">Return to Explore</Link>
            </div>
          </section>
        </main>
      </AppShell>
    );
  }

  const allowedTabs = ["about", "chapters", "reviews", "similar"] as const;
  const requestedTab = Array.isArray(query.tab) ? query.tab[0] : query.tab;
  const tab = allowedTabs.includes(requestedTab as (typeof allowedTabs)[number])
    ? requestedTab as (typeof allowedTabs)[number]
    : "about";
  const pageParam = Array.isArray(query.page) ? query.page[0] : query.page;
  const requestedPage = Number(pageParam);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const requestedSort = Array.isArray(query.sort) ? query.sort[0] : query.sort;
  const reviewSort = requestedSort === "rating" ? "rating" : "recent";
  const supabase = await createClient();

  const [
    { data: progress, error: progressError },
    { data: libraryEntry, error: libraryError },
    { data: follow, error: followError },
  ] = userId
    ? await Promise.all([
        supabase.from("reading_progress").select("chapter_id,scroll_pct").eq("user_id", userId).eq("story_id", story.id).maybeSingle(),
        supabase.from("library_entries").select("shelf").eq("user_id", userId).eq("story_id", story.id).maybeSingle(),
        supabase.from("story_follows").select("user_id").eq("user_id", userId).eq("story_id", story.id).maybeSingle(),
      ])
    : [
        { data: null, error: null },
        { data: null, error: null },
        { data: null, error: null },
      ];
  if (progressError || libraryError || followError) throw new Error("Your story activity could not be loaded.");

  const chapterQuery = supabase
    .from("chapters")
    .select("id,number,title,word_count,status,published_at", { count: "exact" })
    .eq("story_id", story.id)
    .order("number", { ascending: true });
  if (!mayPreview) chapterQuery.eq("status", "published");

  const firstChapterPromise = supabase
    .from("chapters")
    .select("number")
    .eq("story_id", story.id)
    .eq("status", "published")
    .order("number", { ascending: true })
    .limit(1)
    .maybeSingle();
  const targetChapterPromise = progress?.chapter_id
    ? supabase.from("chapters").select("number").eq("id", progress.chapter_id).eq("story_id", story.id).maybeSingle()
    : Promise.resolve({ data: null, error: null });
  const chaptersPromise = tab === "chapters"
    ? chapterQuery.range((page - 1) * CHAPTERS_PER_PAGE, page * CHAPTERS_PER_PAGE - 1)
    : Promise.resolve({ data: [], count: 0, error: null });
  const myReviewPromise = userId
    ? supabase.from("reviews").select("rating,body").eq("story_id", story.id).eq("user_id", userId).maybeSingle()
    : Promise.resolve({ data: null, error: null });
  const reviewsPromise = tab === "reviews"
    ? supabase
        .from("reviews")
        .select("user_id,rating,body,created_at,updated_at")
        .eq("story_id", story.id)
        .order(reviewSort === "rating" ? "rating" : "created_at", { ascending: false })
        .range((page - 1) * CHAPTERS_PER_PAGE, page * CHAPTERS_PER_PAGE - 1)
    : Promise.resolve({ data: [], error: null });

  const [
    { data: firstChapter, error: firstChapterError },
    { data: progressChapter, error: progressChapterError },
    chaptersResult,
    { data: myReview, error: myReviewError },
    reviewsResult,
  ] = await Promise.all([
    firstChapterPromise,
    targetChapterPromise,
    chaptersPromise,
    myReviewPromise,
    reviewsPromise,
  ]);
  if (firstChapterError || progressChapterError || chaptersResult.error || myReviewError || reviewsResult.error) {
    throw new Error("Story chapters or reviews could not be loaded.");
  }
  const chapters = chaptersResult.data ?? [];
  const totalChapters = chaptersResult.count ?? chapters.length;
  const totalPages = Math.max(1, Math.ceil(totalChapters / CHAPTERS_PER_PAGE));
  const readThrough = progressChapter?.number ?? 0;
  const readChapterEligible = Boolean(progress?.chapter_id && progressChapter);
  const chapterToRead = progressChapter?.number ?? firstChapter?.number;
  const readHref = chapterToRead ? `/read/${story.slug}/${chapterToRead}` : null;

  let reviewAuthors = new Map<string, { username: string; display_name: string | null }>();
  const reviewRows = reviewsResult.data ?? [];
  if (reviewRows.length) {
    const authorIds = [...new Set(reviewRows.map((review) => review.user_id))];
    const { data: authors, error } = await supabase
      .from("profiles")
      .select("id,username,display_name")
      .in("id", authorIds);
    if (error) throw new Error("Review authors could not be loaded.");
    reviewAuthors = new Map((authors ?? []).map((author) => [
      author.id,
      { username: author.username, display_name: author.display_name },
    ]));
  }

  const authorName = story.author?.display_name || story.author?.username || "Midnight Library author";
  const readingMinutes = Math.max(1, Math.ceil(story.word_count / 200));
  const storyJsonLd = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: story.title,
    author: { "@type": "Person", name: authorName },
    ...(story.cover_url ? { image: story.cover_url } : {}),
    ...(story.blurb ? { description: story.blurb } : {}),
    inLanguage: "en",
    ...(story.rating_count > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number(story.rating_avg), ratingCount: story.rating_count, bestRating: 5, worstRating: 1 } }
      : {}),
  };

  return (
    <AppShell mobileNavMode="flow">
      <main className="page-enter mx-auto max-w-6xl px-4 pb-8 pt-5 sm:pt-10">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(storyJsonLd).replace(/</g, "\\u003c") }}
        />
        <Link href="/browse" className="inline-flex min-h-11 items-center text-sm text-[var(--text-muted)] underline-offset-4 hover:underline">
          Explore stories
        </Link>

        <section className="mt-4 grid gap-6 lg:grid-cols-[minmax(230px,330px)_minmax(0,1fr)] lg:gap-10">
          <div className="mx-auto w-full max-w-[250px] sm:max-w-[300px] lg:max-w-[330px]">
            <div className="relative aspect-[2/3] overflow-hidden rounded-[var(--radius-cover)] border border-[#ffd98a]/70 shadow-[0_20px_56px_rgba(124,77,255,.42)]">
              {story.cover_url ? (
                <Image src={story.cover_url} alt={`${story.title} cover`} fill priority sizes="(max-width: 1024px) 80vw, 330px" className="object-cover" unoptimized />
              ) : (
                <BookCover title={story.title} className="h-full w-full" />
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {story.genres.map((genre) => (
                <Link key={genre.id} href={`/browse/${genre.slug}`} className="inline-flex min-h-10 items-center rounded-full border border-[var(--glass-border)] bg-white/5 px-4 text-sm text-[var(--text-soft)] hover:border-white/40">
                  {genre.name}
                </Link>
              ))}
              {tags.map((tag) => (
                <Link key={tag} href={`/browse?tag=${encodeURIComponent(tag)}`} className="inline-flex min-h-10 items-center rounded-full border border-[var(--glass-border)] bg-white/5 px-4 text-sm text-[var(--text-muted)] hover:border-white/40">
                  #{tag}
                </Link>
              ))}
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <SectionLabel>{story.is_published ? "A Midnight Library story" : "Author preview"}</SectionLabel>
              {!story.is_published && <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs">Draft</span>}
              {story.maturity === "mature" && <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs">Mature</span>}
            </div>
            <h1 className="mt-3 break-words font-[family-name:var(--font-playfair)] text-4xl font-semibold leading-tight sm:text-5xl">
              {story.title}
            </h1>
            <p className="mt-3 text-[var(--text-muted)]">
              by{" "}
              {story.author?.username ? (
                <Link href={`/u/${story.author.username}`} className="font-medium text-[var(--text-soft)] underline-offset-4 hover:underline">{authorName}</Link>
              ) : authorName}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--text-muted)]">
              <span className="text-[var(--gold)]" aria-label={`${Number(story.rating_avg).toFixed(1)} out of 5 stars`}>
                ★ {story.rating_count ? Number(story.rating_avg).toFixed(1) : "Not rated"}
              </span>
              {story.rating_count > 0 && <span>{story.rating_count} {story.rating_count === 1 ? "review" : "reviews"}</span>}
              <span className="capitalize">{story.status}</span>
              <span>{readingMinutes} min read</span>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["Views", story.view_count],
                ["Votes", story.vote_count],
                ["Followers", story.follower_count],
                ["Chapters", story.chapter_count],
                ["Words", story.word_count],
                ["Rating", story.rating_count ? `${Number(story.rating_avg).toFixed(1)} / 5` : "—"],
              ].map(([label, value]) => (
                <div key={label} className="glass-solid min-w-0 p-3">
                  <dt className="text-[10px] uppercase tracking-[.15em] text-[var(--text-muted)]">{label}</dt>
                  <dd className="mt-1 truncate font-[family-name:var(--font-playfair)] text-lg font-semibold">{typeof value === "number" ? new Intl.NumberFormat().format(value) : value}</dd>
                </div>
              ))}
            </dl>

            <section className="glass mt-6 p-5 sm:p-6">
              <SectionLabel>Synopsis</SectionLabel>
              {story.blurb ? (
                <div className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[var(--text-soft)]">
                  {story.blurb.length > 420 ? (
                    <details>
                      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                        <span>{story.blurb.slice(0, 420)}…</span>
                        <span className="mt-3 block min-h-11 w-fit rounded-full border border-white/15 px-4 py-3 text-xs font-medium text-[var(--text-muted)]">Read more</span>
                      </summary>
                      <p className="mt-3">{story.blurb}</p>
                    </details>
                  ) : story.blurb}
                </div>
              ) : <p className="mt-3 text-sm text-[var(--text-muted)]">The author has not added a synopsis yet.</p>}
            </section>

            <div className="mt-5 flex flex-wrap gap-3">
              {readHref ? (
                <Link href={readHref} className="inline-flex min-h-12 items-center rounded-full border border-white/40 bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-6 text-sm font-semibold shadow-[var(--glow-primary)]">
                  {progressChapter ? "Continue reading" : "Start reading"}
                </Link>
              ) : (
                <span className="inline-flex min-h-12 items-center rounded-full border border-white/15 bg-white/5 px-6 text-sm text-[var(--text-muted)]">
                  {mayPreview ? "No published chapters yet" : "No chapters available yet"}
                </span>
              )}
              <StoryActions
                storyId={story.id}
                signedIn={Boolean(current)}
                isAuthor={isAuthor}
                initialFollowing={Boolean(follow)}
                initialShelf={libraryEntry?.shelf ?? null}
              />
            </div>
          </div>
        </section>

        <nav className="mt-10 flex gap-1 overflow-x-auto border-b border-white/10" aria-label="Story sections">
          {allowedTabs.map((name) => (
            <Link
              key={name}
              href={`/story/${story.slug}?tab=${name}`}
              aria-current={tab === name ? "page" : undefined}
              className={`min-h-12 shrink-0 rounded-t-xl px-5 py-3 text-sm capitalize transition-colors ${tab === name ? "border-b-2 border-[var(--violet)] bg-[rgba(164,123,255,.14)] text-white" : "text-[var(--text-muted)] hover:bg-white/5"}`}
            >
              {name === "about" ? "About" : name}
            </Link>
          ))}
        </nav>

        {tab === "about" && (
          <section className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <article className="glass p-5 sm:p-7">
              <SectionLabel>About this story</SectionLabel>
              <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">{story.title}</h2>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[var(--text-soft)]">{story.blurb || "No synopsis has been written yet."}</p>
              <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-[var(--text-muted)]">Status</dt><dd className="mt-1 capitalize">{story.status}</dd></div>
                <div><dt className="text-[var(--text-muted)]">Last updated</dt><dd className="mt-1">{story.last_chapter_at ? new Date(story.last_chapter_at).toLocaleDateString() : "Not yet published"}</dd></div>
                <div><dt className="text-[var(--text-muted)]">Language</dt><dd className="mt-1">English</dd></div>
                <div><dt className="text-[var(--text-muted)]">Reading time</dt><dd className="mt-1">About {readingMinutes} minutes</dd></div>
              </dl>
            </article>
            <aside className="glass-solid p-5">
              <SectionLabel>Written by</SectionLabel>
              <Link href={story.author?.username ? `/u/${story.author.username}` : "/browse"} className="mt-4 flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--gold)]">
                <Avatar name={authorName} src={story.author?.avatar_url ?? undefined} />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{authorName}</span>
                  {story.author?.username && <span className="mt-1 block text-xs text-[var(--text-muted)]">@{story.author.username}</span>}
                </span>
              </Link>
              {story.author?.bio && <p className="mt-4 line-clamp-5 text-sm leading-6 text-[var(--text-muted)]">{story.author.bio}</p>}
            </aside>
          </section>
        )}

        {tab === "chapters" && (
          <section className="mt-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div><SectionLabel>Reading order</SectionLabel><h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">Chapters</h2></div>
              <span className="text-sm text-[var(--text-muted)]">{totalChapters} {totalChapters === 1 ? "chapter" : "chapters"}</span>
            </div>
            {chapters.length ? (
              <>
                <ol className="grid gap-3">
                  {chapters.map((chapter) => {
                    const hasRead = chapter.status === "published" && chapter.number <= readThrough;
                    const chapterHref = `/read/${story.slug}/${chapter.number}`;
                    return (
                      <li key={chapter.id} className="glass-solid flex min-w-0 items-center gap-4 p-4">
                        <span className={`grid size-10 shrink-0 place-items-center rounded-full border text-xs ${hasRead ? "border-[var(--violet)] bg-[rgba(124,77,255,.2)] text-[var(--text)]" : "border-white/15 bg-white/5 text-[var(--text-muted)]"}`} aria-label={hasRead ? "Read" : "Unread"}>
                          {hasRead ? "Read" : String(chapter.number).padStart(2, "0")}
                        </span>
                        <div className="min-w-0 flex-1">
                          {chapter.status === "published" ? (
                            <Link href={chapterHref} className="block truncate font-[family-name:var(--font-playfair)] text-lg font-semibold hover:text-[var(--text-soft)]">
                              {chapter.number}. {chapter.title}
                            </Link>
                          ) : (
                            <p className="truncate font-[family-name:var(--font-playfair)] text-lg font-semibold">{chapter.number}. {chapter.title}</p>
                          )}
                          <p className="mt-1 text-xs text-[var(--text-muted)]">
                            {chapter.status !== "published" ? "Draft" : chapter.published_at ? new Date(chapter.published_at).toLocaleDateString() : "Published"}
                            <span aria-hidden="true"> · </span>
                            {new Intl.NumberFormat().format(chapter.word_count)} words
                          </p>
                        </div>
                        {chapter.status === "published" ? (
                          <Link href={chapterHref} className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-sm text-[var(--text-muted)] underline-offset-4 hover:underline">Read</Link>
                        ) : <span className="px-3 text-sm text-[var(--text-muted)]">Draft</span>}
                      </li>
                    );
                  })}
                </ol>
                <Pagination current={page} total={totalPages} slug={story.slug} tab="chapters" />
              </>
            ) : (
              <EmptyState
                title="The first chapter is still being written"
                description={mayPreview ? "Your draft chapters will appear here once they are saved." : "Check back when the author publishes the opening chapter."}
                action={mayPreview ? <Link className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-5 text-sm" href={`/studio/story/${story.id}`}>Open story studio</Link> : <Link className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-5 text-sm" href="/browse">Explore other stories</Link>}
              />
            )}
          </section>
        )}

        {tab === "reviews" && (
          <section className="mt-6">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div><SectionLabel>Reader impressions</SectionLabel><h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">Reviews</h2></div>
              <div className="flex gap-2 text-sm">
                <Link className={`min-h-11 rounded-full px-4 py-3 ${reviewSort === "recent" ? "bg-white/10" : "text-[var(--text-muted)]"}`} href={`/story/${story.slug}?tab=reviews&sort=recent`}>Recent</Link>
                <Link className={`min-h-11 rounded-full px-4 py-3 ${reviewSort === "rating" ? "bg-white/10" : "text-[var(--text-muted)]"}`} href={`/story/${story.slug}?tab=reviews&sort=rating`}>Highest rated</Link>
              </div>
            </div>
            {current && readChapterEligible && !isAuthor && (
              <ReviewForm storyId={story.id} initialRating={myReview?.rating ?? 0} initialBody={myReview?.body ?? ""} hasReview={Boolean(myReview)} />
            )}
            {current && !readChapterEligible && !isAuthor && (
              <p className="glass-solid mt-5 p-4 text-sm text-[var(--text-muted)]">Read at least one chapter to leave a review.</p>
            )}
            {!current && (
              <p className="glass-solid mt-5 p-4 text-sm text-[var(--text-muted)]">
                <Link href="/login" className="underline underline-offset-4">Sign in</Link> and read a chapter to leave a review.
              </p>
            )}
            {reviewRows.length ? (
              <>
                <ol className="mt-5 grid gap-3">
                  {reviewRows.map((review) => {
                    const author = reviewAuthors.get(review.user_id);
                    return (
                      <li key={review.user_id} className="glass-solid p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link href={author ? `/u/${author.username}` : "/browse"} className="font-medium hover:underline">
                            {author?.display_name || author?.username || "Reader"}
                          </Link>
                          <span className="text-sm text-[var(--gold)]" aria-label={`${review.rating} out of 5 stars`}>
                            {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                          </span>
                        </div>
                        <time className="mt-1 block text-xs text-[var(--text-muted)]" dateTime={review.updated_at}>
                          {new Date(review.updated_at).toLocaleDateString()}
                        </time>
                        {review.body && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[var(--text-soft)]">{review.body}</p>}
                      </li>
                    );
                  })}
                </ol>
                {story.rating_count > CHAPTERS_PER_PAGE && <Pagination current={page} total={Math.ceil(story.rating_count / CHAPTERS_PER_PAGE)} slug={story.slug} tab="reviews" sort={reviewSort} />}
              </>
            ) : (
              <div className="mt-5">
                <EmptyState title="No reviews yet" description="A thoughtful first impression can help another reader find their next story." action={<span className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-5 text-sm">Be the first to share yours</span>} />
              </div>
            )}
          </section>
        )}

        {tab === "similar" && (
          <SimilarStories story={story} canViewMature={canReadMature(current?.profile)} aiEnabled={aiConfig.enabled} />
        )}
      </main>
    </AppShell>
  );
}

function Pagination({
  current,
  total,
  slug,
  tab,
  sort,
}: {
  current: number;
  total: number;
  slug: string;
  tab: string;
  sort?: string;
}) {
  if (total <= 1) return null;
  const href = (page: number) => `/story/${slug}?tab=${tab}&page=${page}${sort ? `&sort=${sort}` : ""}`;
  return (
    <nav className="mt-5 flex items-center justify-between gap-3" aria-label={`${tab} pages`}>
      {current > 1 ? <Link className="glass inline-flex min-h-11 items-center rounded-full px-5 text-sm" href={href(current - 1)}>Previous</Link> : <span />}
      <span className="text-sm text-[var(--text-muted)]">Page {current} of {total}</span>
      {current < total ? <Link className="glass inline-flex min-h-11 items-center rounded-full px-5 text-sm" href={href(current + 1)}>Next</Link> : <span />}
    </nav>
  );
}

async function SimilarStories({
  story,
  canViewMature,
  aiEnabled,
}: {
  story: NonNullable<Awaited<ReturnType<typeof loadStory>>>;
  canViewMature: boolean;
  aiEnabled: boolean;
}) {
  if (!story) return null;
  let similar = [] as Awaited<ReturnType<typeof getSemanticSimilarStories>>;
  if (aiEnabled && story.is_published && !story.is_hidden) {
    try {
      similar = await getSemanticSimilarStories(story.id, canViewMature);
    } catch (error) {
      console.error("Semantic similar stories failed:", error instanceof Error ? error.message : "unknown error");
    }
  }
  if (!similar.length) {
    const groups = await Promise.all([
      ...story.genres.slice(0, 3).map((genre) => getStoriesByGenre(genre.slug, canViewMature, 8)),
      ...(story.tags as string[]).slice(0, 3).map((tag) => getStoriesByTag(tag, canViewMature, 8)),
    ]);
    similar = groups.flat();
  }
  const seen = new Set([story.id]);
  similar = similar.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  }).slice(0, 8);
  return (
    <section className="mt-6">
      <div className="mb-4"><SectionLabel>Worlds with a similar feel</SectionLabel><h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">Similar stories</h2></div>
      {similar.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {similar.map((item) => <StoryCard key={item.id} story={item} />)}
        </div>
      ) : (
        <EmptyState title="No close companions yet" description="Explore a genre or tag to find another story to settle into." action={<Link className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-5 text-sm" href={story.genres[0] ? `/browse/${story.genres[0].slug}` : "/browse"}>Browse stories</Link>} />
      )}
    </section>
  );
}
