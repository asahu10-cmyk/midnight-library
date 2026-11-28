import Image from "next/image";
import Link from "next/link";
import { BookCover } from "@/components/glass/primitives";
import type { StoryCardItem } from "@/lib/queries/stories";

export function StoryCard({
  story,
  compact = false,
}: {
  story: StoryCardItem;
  compact?: boolean;
}) {
  const authorName =
    story.author?.display_name || story.author?.username || "Midnight Library author";
  return (
    <article className={`glass-solid min-w-0 p-3 ${compact ? "w-[154px] shrink-0 snap-start" : ""}`}>
      <Link
        href={`/story/${story.slug}`}
        className="group block rounded-[var(--radius-cover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gold)]"
        aria-label={`Read ${story.title} by ${authorName}`}
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-[var(--radius-cover)]">
          {story.cover_url ? (
            <Image
              src={story.cover_url}
              alt={`${story.title} cover`}
              fill
              sizes={compact ? "154px" : "(max-width: 640px) 45vw, 220px"}
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              unoptimized
            />
          ) : (
            <BookCover title={story.title} className="h-full w-full" />
          )}
        </div>
      </Link>
      <h3 className="mt-3 line-clamp-2 min-h-12 font-[family-name:var(--font-playfair)] text-base font-semibold leading-6">
        <Link href={`/story/${story.slug}`} className="hover:text-[var(--text-soft)]">
          {story.title}
        </Link>
      </h3>
      <p className="mt-1 truncate text-xs text-[var(--text-muted)]">
        by{" "}
        {story.author?.username ? (
          <Link href={`/u/${story.author.username}`} className="hover:underline">
            {authorName}
          </Link>
        ) : (
          authorName
        )}
      </p>
      {story.genres.length > 0 && (
        <div className="mt-2 flex gap-1 overflow-hidden">
          {story.genres.slice(0, 2).map((genre) => (
            <Link
              key={genre.id}
              href={`/browse/${genre.slug}`}
              className="truncate rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-[var(--text-muted)] hover:border-white/30"
            >
              {genre.name}
            </Link>
          ))}
        </div>
      )}
      <p className="mt-2 truncate text-[11px] text-[var(--text-muted)]">
        {new Intl.NumberFormat().format(story.chapter_count)} chapters
        <span aria-hidden="true"> · </span>
        {story.rating_count > 0
          ? `${Number(story.rating_avg).toFixed(1)} rating`
          : `${new Intl.NumberFormat().format(story.vote_count)} votes`}
      </p>
    </article>
  );
}

export function StoryGrid({ stories }: { stories: StoryCardItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
      {stories.map((story) => (
        <StoryCard key={story.id} story={story} />
      ))}
    </div>
  );
}
