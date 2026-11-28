import Link from "next/link";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { BrowseResults } from "@/components/discovery/browse-results";
import { SearchBox } from "@/components/discovery/search-box";
import { SectionLabel } from "@/components/glass/primitives";
import {
  canReadMature,
  getBrowseStories,
  getGenres,
  normalizeBrowseFilters,
} from "@/lib/queries/stories";
import { getCurrentUser } from "@/lib/supabase/auth";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function BrowsePageView({
  searchParams,
  genreSlug,
}: {
  searchParams: SearchParams;
  genreSlug?: string;
}) {
  await connection();
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    const first = firstValue(value);
    if (first) params.set(key, first);
  }
  const filters = normalizeBrowseFilters(params);
  if (genreSlug) filters.genre = genreSlug;
  const [current, genres] = await Promise.all([getCurrentUser(), getGenres()]);
  const allowMature = canReadMature(current?.profile);
  const [{ stories, nextCursor }, activeGenre] = await Promise.all([
    getBrowseStories(filters, allowMature),
    filters.genre
      ? Promise.resolve(genres.find((genre) => genre.slug === filters.genre) ?? null)
      : Promise.resolve(null),
  ]);
  const action = genreSlug ? `/browse/${genreSlug}` : "/browse";

  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-6xl px-4 pb-10 pt-5 sm:pt-10">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,.8fr)] lg:items-end">
          <div>
            <SectionLabel>Browse the library</SectionLabel>
            <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold capitalize sm:text-5xl">
              {activeGenre?.name || "Find your next story"}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">
              Follow a genre, choose a reading pace, or see what readers are enjoying this week.
            </p>
          </div>
          <SearchBox className="w-full" />
        </div>

        <nav className="-mx-4 mt-6 flex snap-x gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" aria-label="Story genres">
          <Link
            href="/browse"
            className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm ${!filters.genre ? "border-[rgba(164,123,255,.55)] bg-[rgba(164,123,255,.22)]" : "border-[var(--glass-border)] bg-white/5"}`}
          >
            All genres
          </Link>
          {genres.map((genre) => (
            <Link
              key={genre.id}
              href={`/browse/${genre.slug}`}
              aria-current={filters.genre === genre.slug ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm ${filters.genre === genre.slug ? "border-[rgba(164,123,255,.55)] bg-[rgba(164,123,255,.22)]" : "border-[var(--glass-border)] bg-white/5"}`}
            >
              {genre.name}
            </Link>
          ))}
        </nav>

        <details className="glass-solid mt-5 rounded-2xl p-4">
          <summary className="min-h-11 cursor-pointer py-3 font-medium">
            Filters and sorting
          </summary>
          <form action={action} method="get" className="grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            {filters.genre && <input type="hidden" name="genre" value={filters.genre} />}
            <label className="grid gap-2 text-sm text-[var(--text-muted)]">
              Story status
              <select name="status" defaultValue={filters.status ?? ""} className="glass-input">
                <option value="">Any status</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="hiatus">On hiatus</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm text-[var(--text-muted)]">
              Minimum chapters
              <input
                type="number"
                name="minChapters"
                min={1}
                max={500}
                defaultValue={filters.minChapters ?? ""}
                className="glass-input"
                placeholder="Any length"
              />
            </label>
            <label className="grid gap-2 text-sm text-[var(--text-muted)]">
              Sort stories
              <select name="sort" defaultValue={filters.sort ?? "popular"} className="glass-input">
                <option value="popular">Weekly rankings</option>
                <option value="new">Newest published</option>
                <option value="updated">Recently updated</option>
                <option value="rating">Highest rated</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm text-[var(--text-muted)]">
              Tag
              <input
                name="tag"
                defaultValue={filters.tag ?? ""}
                className="glass-input"
                placeholder="e.g. found family"
                maxLength={40}
              />
            </label>
            <div className="sm:col-span-2 lg:col-span-4">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center rounded-full bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold shadow-[var(--glow-primary)]"
              >
                Apply filters
              </button>
            </div>
          </form>
        </details>

        <section className="mt-7" aria-label="Stories">
          <p className="mb-4 text-sm text-[var(--text-muted)]">
            {stories.length} {stories.length === 1 ? "story" : "stories"}
            {filters.tag ? ` tagged “${filters.tag}”` : ""}
          </p>
          <BrowseResults
            key={JSON.stringify(filters)}
            initialStories={stories}
            initialCursor={nextCursor}
            filters={filters}
          />
        </section>
      </main>
    </AppShell>
  );
}
