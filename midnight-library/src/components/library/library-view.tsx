"use client";

import Image from "next/image";
import Link from "next/link";
import { LayoutGrid, List } from "lucide-react";
import { useActionState, useMemo, useState } from "react";
import {
  BookCover,
  EmptyState,
  ProgressBar,
  SectionLabel,
} from "@/components/glass/primitives";
import {
  updateLibraryEntryAction,
  type LibraryActionState,
} from "@/lib/actions/library";
import type { LibraryItem } from "@/lib/queries/library";

const tabs = [
  { id: "reading", label: "Reading" },
  { id: "want_to_read", label: "Want to Read" },
  { id: "finished", label: "Finished" },
  { id: "following", label: "Following" },
  { id: "history", label: "History" },
] as const;

type TabId = (typeof tabs)[number]["id"];
type SortMode = "recent" | "title" | "updated";
type FilterMode = "all" | "in-progress" | "new-chapters";

function activityTime(item: LibraryItem) {
  return item.last_read_at ?? item.added_at ?? item.followed_at ?? "";
}

function chapterProgress(item: LibraryItem) {
  if (!item.chapter_count) return 0;
  return Math.min(
    100,
    Math.round((item.chapters_read / item.chapter_count) * 100),
  );
}

function LibraryItemControls({
  item,
  compact,
}: {
  item: LibraryItem;
  compact: boolean;
}) {
  const [state, action, pending] = useActionState<LibraryActionState, FormData>(
    updateLibraryEntryAction,
    {},
  );

  return (
    <div className="mt-4">
      <form
        action={action}
        className={`gap-2 ${compact ? "grid grid-cols-1" : "flex flex-wrap items-center"}`}
      >
        <input type="hidden" name="storyId" value={item.story_id} />
        <label className="sr-only" htmlFor={`shelf-${item.story_id}`}>
          Shelf for {item.title}
        </label>
        <select
          id={`shelf-${item.story_id}`}
          name="shelf"
          defaultValue={item.shelf ?? "reading"}
          className={`min-h-11 rounded-full border border-[var(--glass-border)] bg-[var(--glass-solid)] px-3 text-xs text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] ${
            compact ? "w-full" : "min-w-0 flex-1"
          }`}
        >
          <option value="reading">Reading</option>
          <option value="want_to_read">Want to Read</option>
          <option value="finished">Finished</option>
        </select>
        <button
          type="submit"
          name="operation"
          value="move"
          disabled={pending}
          aria-label={`Move to shelf: ${item.title}`}
          className={`min-h-11 rounded-full border border-[var(--glass-border)] bg-white/5 px-4 text-xs font-medium text-[var(--text-soft)] transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] disabled:opacity-50 ${
            compact ? "w-full" : ""
          }`}
        >
          {pending ? "Saving…" : compact ? "Move to shelf" : "Move"}
        </button>
        {item.has_library_entry && (
          <button
            type="submit"
            name="operation"
            value="remove"
            disabled={pending}
            aria-label={`Remove ${item.title} from your library`}
            className={`min-h-11 rounded-full px-3 text-xs text-[var(--text-muted)] transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] disabled:opacity-50 ${
              compact ? "w-full" : ""
            }`}
          >
            Remove
          </button>
        )}
      </form>
      {state.error && (
        <p role="alert" className="mt-2 text-xs text-rose-200">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="mt-2 text-xs text-[var(--text-muted)]">
          {state.success}
        </p>
      )}
    </div>
  );
}

function LibraryCard({
  item,
  layout,
}: {
  item: LibraryItem;
  layout: "grid" | "list";
}) {
  const progress = chapterProgress(item);
  const resumeHref = item.resume_chapter_number
    ? `/read/${item.slug}/${item.resume_chapter_number}`
    : `/story/${item.slug}`;
  const resumeLabel = item.resume_chapter_number ? "Resume" : "View story";
  const author = item.author_display_name || item.author_username;

  return (
    <article
      className={`glass-solid min-w-0 p-3 ${
        layout === "list"
          ? "grid grid-cols-[76px_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-5"
          : ""
      }`}
    >
      <Link
        href={`/story/${item.slug}`}
        className={`group block overflow-hidden rounded-[var(--radius-cover)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gold)] ${
          layout === "list" ? "w-full" : ""
        }`}
        aria-label={`View ${item.title} by ${author}`}
      >
        <div className="relative aspect-[2/3] w-full">
          {item.cover_url ? (
            <Image
              src={item.cover_url}
              alt={`${item.title} cover`}
              fill
              sizes={
                layout === "list" ? "96px" : "(max-width: 640px) 45vw, 220px"
              }
              className="rounded-[var(--radius-cover)] border border-[#ffd98a]/60 object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              unoptimized
            />
          ) : (
            <BookCover title={item.title} className="h-full w-full" />
          )}
        </div>
      </Link>

      <div className={`min-w-0 ${layout === "list" ? "pt-1" : ""}`}>
        <h2 className="line-clamp-2 font-[family-name:var(--font-playfair)] text-lg leading-6 font-semibold">
          <Link
            href={`/story/${item.slug}`}
            className="hover:text-[var(--text-soft)]"
          >
            {item.title}
          </Link>
        </h2>
        <p className="mt-1 truncate text-xs text-[var(--text-muted)]">
          by {author}
        </p>
        {item.current_chapter_title && (
          <p className="mt-2 line-clamp-1 text-xs text-[var(--text-muted)]">
            Last opened: {item.current_chapter_title}
          </p>
        )}

        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <span>Chapters read</span>
            <span>
              {item.chapters_read} / {item.chapter_count}
            </span>
          </div>
          <ProgressBar
            value={progress}
            label={`${item.title} reading progress`}
          />
        </div>

        <div className="mt-3 flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
          {item.new_chapters > 0 && (
            <span className="rounded-full border border-[var(--glass-border)] bg-white/10 px-2.5 py-1 text-[var(--text-soft)]">
              {item.new_chapters} new{" "}
              {item.new_chapters === 1 ? "chapter" : "chapters"}
            </span>
          )}
          {item.last_chapter_at && (
            <span>
              Updated{" "}
              <time dateTime={item.last_chapter_at}>
                {new Intl.DateTimeFormat(undefined, {
                  dateStyle: "medium",
                }).format(new Date(item.last_chapter_at))}
              </time>
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={resumeHref}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/40 bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold text-white shadow-[var(--glow-primary)] transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
          >
            {resumeLabel}
          </Link>
        </div>
        <LibraryItemControls item={item} compact={layout === "grid"} />
      </div>
    </article>
  );
}

export function LibraryView({ items }: { items: LibraryItem[] }) {
  const [activeTab, setActiveTab] = useState<TabId>("reading");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [sort, setSort] = useState<SortMode>("recent");
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  const tabItems = useMemo(() => {
    switch (activeTab) {
      case "reading":
      case "want_to_read":
      case "finished":
        return items.filter((item) => item.shelf === activeTab);
      case "following":
        return items.filter((item) => item.is_following);
      case "history":
        return items.filter((item) => item.last_read_at);
    }
  }, [activeTab, items]);

  const visibleItems = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    const filtered = tabItems.filter((item) => {
      const matchesSearch =
        !needle ||
        item.title.toLocaleLowerCase().includes(needle) ||
        item.author_username.toLocaleLowerCase().includes(needle) ||
        (item.author_display_name ?? "").toLocaleLowerCase().includes(needle);
      const matchesFilter =
        filter === "all" ||
        (filter === "in-progress" && item.chapters_read > 0) ||
        (filter === "new-chapters" && item.new_chapters > 0);
      return matchesSearch && matchesFilter;
    });

    return filtered.sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "updated") {
        return (b.last_chapter_at ?? "").localeCompare(a.last_chapter_at ?? "");
      }
      return activityTime(b).localeCompare(activityTime(a));
    });
  }, [filter, search, sort, tabItems]);

  const emptyDescription =
    activeTab === "history"
      ? "Stories you have read will gather here, ready whenever you wish to return."
      : activeTab === "following"
        ? "Follow a story to keep its new chapters close."
        : activeTab === "reading"
          ? "Choose a story and your place will be saved across devices."
          : activeTab === "want_to_read"
            ? "Keep a list of stories you hope to read next."
            : "Stories you finish will be kept here.";

  return (
    <section aria-label="Your library">
      <div className="overflow-x-auto pb-2">
        <div
          className="glass inline-flex min-w-full gap-1 rounded-full p-1 sm:min-w-0"
          role="tablist"
          aria-label="Library shelves"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`library-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls="library-panel"
              onClick={() => {
                setActiveTab(tab.id);
                setFilter("all");
              }}
              className={`min-h-11 shrink-0 rounded-full px-4 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] ${
                activeTab === tab.id
                  ? "bg-[rgba(164,123,255,.24)] text-white shadow-[0_0_20px_rgba(140,90,255,.35)]"
                  : "text-[var(--text-muted)] hover:bg-white/5"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div
        id="library-panel"
        role="tabpanel"
        aria-labelledby={`library-tab-${activeTab}`}
        className="mt-6"
      >
        <div className="glass-solid rounded-[28px] p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_auto_auto] md:items-end">
            <div>
              <label
                htmlFor="library-search"
                className="mb-2 block text-xs text-[var(--text-muted)]"
              >
                Search your shelves
              </label>
              <input
                id="library-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Title or author"
                className="min-h-11 w-full rounded-full border border-[var(--glass-border)] bg-white/5 px-4 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
              />
            </div>

            <div>
              <span className="mb-2 block text-xs text-[var(--text-muted)]">
                Filter
              </span>
              <div
                className="flex gap-1"
                role="group"
                aria-label="Filter library stories"
              >
                {(
                  [
                    ["all", "All"],
                    ["in-progress", "In progress"],
                    ["new-chapters", "New chapters"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={filter === id}
                    onClick={() => setFilter(id)}
                    className={`min-h-11 rounded-full border px-3 text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] ${
                      filter === id
                        ? "border-[rgba(164,123,255,.55)] bg-[rgba(164,123,255,.2)] text-white"
                        : "border-[var(--glass-border)] bg-white/5 text-[var(--text-muted)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-end gap-3">
              <div className="min-w-32 flex-1">
                <label
                  htmlFor="library-sort"
                  className="mb-2 block text-xs text-[var(--text-muted)]"
                >
                  Sort by
                </label>
                <select
                  id="library-sort"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortMode)}
                  className="min-h-11 w-full rounded-full border border-[var(--glass-border)] bg-[var(--glass-solid)] px-3 text-sm text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
                >
                  <option value="recent">Recent</option>
                  <option value="title">Title</option>
                  <option value="updated">Updated</option>
                </select>
              </div>
              <div
                className="flex gap-1"
                role="group"
                aria-label="Library layout"
              >
                <button
                  type="button"
                  aria-label="Grid view"
                  aria-pressed={layout === "grid"}
                  onClick={() => setLayout("grid")}
                  className={`min-h-11 min-w-11 rounded-full border text-sm ${layout === "grid" ? "border-[rgba(164,123,255,.55)] bg-[rgba(164,123,255,.2)]" : "border-[var(--glass-border)] bg-white/5"} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]`}
                >
                  <LayoutGrid aria-hidden="true" size={18} />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  aria-pressed={layout === "list"}
                  onClick={() => setLayout("list")}
                  className={`min-h-11 min-w-11 rounded-full border text-sm ${layout === "list" ? "border-[rgba(164,123,255,.55)] bg-[rgba(164,123,255,.2)]" : "border-[var(--glass-border)] bg-white/5"} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]`}
                >
                  <List aria-hidden="true" size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-end justify-between gap-3">
          <div>
            <SectionLabel>
              {tabs.find((tab) => tab.id === activeTab)?.label}
            </SectionLabel>
            <p
              className="mt-1 text-sm text-[var(--text-muted)]"
              aria-live="polite"
            >
              {visibleItems.length}{" "}
              {visibleItems.length === 1 ? "story" : "stories"}
            </p>
          </div>
          <Link
            href="/browse"
            className="inline-flex min-h-11 items-center rounded-full px-3 text-sm text-[var(--text-soft)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
          >
            Explore stories
          </Link>
        </div>

        {visibleItems.length ? (
          <div
            className={`mt-4 ${layout === "grid" ? "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" : "grid grid-cols-1 gap-3"}`}
          >
            {visibleItems.map((item) => (
              <LibraryCard key={item.story_id} item={item} layout={layout} />
            ))}
          </div>
        ) : search || filter !== "all" ? (
          <div className="mt-5">
            <EmptyState
              title="No stories match"
              description="Try another title, author, or filter to find what you are looking for."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                  className="min-h-11 rounded-full border border-[var(--glass-border)] bg-white/5 px-5 text-sm font-medium hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
                >
                  Clear search and filters
                </button>
              }
            />
          </div>
        ) : (
          <div className="mt-5">
            <EmptyState
              title={
                activeTab === "reading"
                  ? "Your reading shelf is quiet"
                  : activeTab === "want_to_read"
                    ? "A story for later"
                    : activeTab === "finished"
                      ? "Your next ending awaits"
                      : activeTab === "following"
                        ? "No followed stories yet"
                        : "Your reading history is waiting"
              }
              description={emptyDescription}
              action={
                <Link
                  href="/browse"
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/40 bg-[linear-gradient(135deg,var(--primary-from),var(--primary-to))] px-5 text-sm font-semibold text-white shadow-[var(--glow-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
                >
                  Explore stories
                </Link>
              }
            />
          </div>
        )}
      </div>
    </section>
  );
}
