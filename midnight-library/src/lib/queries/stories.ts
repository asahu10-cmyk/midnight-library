import "server-only";

import { cacheLife } from "next/cache";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { reciprocalRankFusion } from "@/lib/ai/search-ranking";
import { semanticStoryIds, similarStoryIds } from "@/lib/ai/search";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseUrl } from "@/lib/supabase/url";

const storyColumns =
  "id,title,slug,blurb,cover_url,author_id,status,maturity,tags,is_featured,view_count,vote_count,follower_count,chapter_count,word_count,rating_avg,rating_count,published_at,last_chapter_at,updated_at";
const PAGE_SIZE = 18;
const RANKING_BATCH_SIZE = PAGE_SIZE * 10;

export type StoryRecord = {
  id: string;
  title: string;
  slug: string;
  blurb: string | null;
  cover_url: string | null;
  author_id: string;
  status: "ongoing" | "completed" | "hiatus";
  maturity: "everyone" | "teen" | "mature";
  tags: string[];
  is_featured: boolean;
  view_count: number;
  vote_count: number;
  follower_count: number;
  chapter_count: number;
  word_count: number;
  rating_avg: number;
  rating_count: number;
  published_at: string | null;
  last_chapter_at: string | null;
  updated_at: string;
};

export type StoryCardItem = StoryRecord & {
  author: { username: string; display_name: string | null } | null;
  genres: { id: number; slug: string; name: string }[];
};

export type BrowseFilters = {
  genre?: string;
  tag?: string;
  status?: "ongoing" | "completed" | "hiatus";
  minChapters?: number;
  sort?: "popular" | "new" | "updated" | "rating";
};

type Cursor = { value: string; id: string };

function publicClient() {
  return createSupabaseClient(
    getSupabaseUrl(),
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

function applyMaturity<T extends { neq: (column: string, value: string) => T }>(
  query: T,
  allowMature: boolean,
) {
  return allowMature ? query : query.neq("maturity", "mature");
}

function storyQuery(
  client: ReturnType<typeof publicClient>,
  allowMature: boolean,
) {
  let query = client
    .from("stories")
    .select(storyColumns)
    .eq("is_published", true)
    .eq("is_hidden", false);
  query = applyMaturity(query, allowMature);
  return query;
}

async function hydrateStories(rows: StoryRecord[]): Promise<StoryCardItem[]> {
  if (!rows.length) return [];
  const client = publicClient();
  const authorIds = [...new Set(rows.map((story) => story.author_id))];
  const storyIds = rows.map((story) => story.id);
  const [{ data: authors }, { data: joins }] = await Promise.all([
    client
      .from("profiles")
      .select("id,username,display_name")
      .in("id", authorIds),
    client
      .from("story_genres")
      .select("story_id,genres(id,slug,name)")
      .in("story_id", storyIds),
  ]);
  const authorMap = new Map(
    (authors ?? []).map((author) => [
      author.id,
      { username: author.username, display_name: author.display_name },
    ]),
  );
  const genreMap = new Map<string, StoryCardItem["genres"]>();
  for (const join of joins ?? []) {
    const genre = (
      join as unknown as {
        genres: { id: number; slug: string; name: string } | null;
      }
    ).genres;
    if (!genre) continue;
    const current = genreMap.get(join.story_id) ?? [];
    current.push(genre);
    genreMap.set(join.story_id, current);
  }
  return rows.map((story) => ({
    ...story,
    author: authorMap.get(story.author_id) ?? null,
    genres: genreMap.get(story.id) ?? [],
  }));
}

async function cachedSection(
  kind: "new" | "updated" | "featured" | "genre" | "tag" | "author",
  value: string | undefined,
  allowMature: boolean,
  limit: number,
): Promise<StoryCardItem[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  const client = publicClient();
  let query = storyQuery(client, allowMature);

  if (kind === "featured") query = query.eq("is_featured", true);
  if (kind === "author" && value) query = query.eq("author_id", value);
  if (kind === "tag" && value) query = query.contains("tags", [value]);
  if (kind === "genre" && value) {
    const { data: genre } = await client
      .from("genres")
      .select("id")
      .eq("slug", value)
      .maybeSingle();
    if (!genre) return [];
    const { data: matches } = await client
      .from("story_genres")
      .select("story_id")
      .eq("genre_id", genre.id);
    const ids = [...new Set((matches ?? []).map((row) => row.story_id))];
    if (!ids.length) return [];
    query = query.in("id", ids);
  }
  if (kind === "new") query = query.order("published_at", { ascending: false });
  else if (kind === "updated")
    query = query.order("last_chapter_at", { ascending: false });
  else query = query.order("updated_at", { ascending: false });
  const { data } = await query.limit(limit);
  return hydrateStories((data ?? []) as unknown as StoryRecord[]);
}

export async function getTrendingStories(
  allowMature: boolean,
  limit = 12,
): Promise<StoryCardItem[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  const client = publicClient();
  const { data: ranking } = await client
    .from("story_rankings_weekly")
    .select("story_id,score")
    .order("score", { ascending: false })
    .limit(limit * 3);
  const ids = (ranking ?? []).map((entry) => entry.story_id);
  if (!ids.length) {
    const fallback = storyQuery(client, allowMature);
    const { data } = await fallback
      .order("vote_count", { ascending: false })
      .order("updated_at", { ascending: false })
      .limit(limit);
    return hydrateStories((data ?? []) as unknown as StoryRecord[]);
  }
  const query = storyQuery(client, allowMature);
  const { data } = await query.in("id", ids);
  const byId = new Map(
    ((data ?? []) as unknown as StoryRecord[]).map((story) => [
      story.id,
      story,
    ]),
  );
  const ordered = ids.flatMap((id) => {
    const story = byId.get(id);
    return story ? [story] : [];
  });
  return hydrateStories(ordered.slice(0, limit));
}

export const getNewStories = (allowMature: boolean, limit = 12) =>
  cachedSection("new", undefined, allowMature, limit);
export const getRecentlyUpdatedStories = (allowMature: boolean, limit = 12) =>
  cachedSection("updated", undefined, allowMature, limit);
export const getEditorsPicks = (allowMature: boolean, limit = 12) =>
  cachedSection("featured", undefined, allowMature, limit);
export const getStoriesByGenre = (
  slug: string,
  allowMature: boolean,
  limit = 12,
) => cachedSection("genre", slug, allowMature, limit);
export const getStoriesByTag = (
  tag: string,
  allowMature: boolean,
  limit = 12,
) => cachedSection("tag", tag, allowMature, limit);
export const getStoriesByAuthor = (
  authorId: string,
  allowMature: boolean,
  limit = 24,
) => cachedSection("author", authorId, allowMature, limit);

export function canReadMature(
  profile: {
    show_mature?: boolean | null;
    birthdate?: string | null;
  } | null,
) {
  if (!profile?.show_mature || !profile.birthdate) return false;
  const birthday = new Date(`${profile.birthdate}T00:00:00Z`);
  if (Number.isNaN(birthday.getTime())) return false;
  const now = new Date();
  let age = now.getUTCFullYear() - birthday.getUTCFullYear();
  if (
    now.getUTCMonth() < birthday.getUTCMonth() ||
    (now.getUTCMonth() === birthday.getUTCMonth() &&
      now.getUTCDate() < birthday.getUTCDate())
  ) {
    age--;
  }
  return age >= 18;
}

export async function getContinueReading(
  userId: string,
  allowMature: boolean,
): Promise<
  (StoryCardItem & {
    progress: number;
    chapterTitle: string | null;
    chapterNumber: number | null;
  })[]
> {
  const client = await createClient();
  const { data: progress } = await client
    .from("reading_progress")
    .select("story_id,chapter_id,scroll_pct,updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(12);
  if (!progress?.length) return [];

  const storyIds = progress.map((entry) => entry.story_id);
  let query = client
    .from("stories")
    .select(storyColumns)
    .in("id", storyIds)
    .eq("is_published", true)
    .eq("is_hidden", false);
  query = applyMaturity(query, allowMature);
  const { data: stories } = await query;
  const storyRows = (stories ?? []) as unknown as StoryRecord[];
  const hydrated = await hydrateStories(storyRows);
  const byId = new Map(hydrated.map((story) => [story.id, story]));
  const chapterIds = progress.flatMap((entry) =>
    entry.chapter_id ? [entry.chapter_id] : [],
  );
  const { data: chapters } = chapterIds.length
    ? await client
        .from("chapters")
        .select("id,title,number")
        .in("id", chapterIds)
    : { data: [] };
  const chapterById = new Map(
    (chapters ?? []).map((chapter) => [
      chapter.id,
      { title: chapter.title, number: chapter.number },
    ]),
  );
  return progress.flatMap((entry) => {
    const story = byId.get(entry.story_id);
    const chapter = entry.chapter_id ? chapterById.get(entry.chapter_id) : null;
    return story
      ? [
          {
            ...story,
            progress: Math.max(
              0,
              Math.min(100, Math.round(entry.scroll_pct * 100)),
            ),
            chapterTitle: chapter?.title ?? null,
            chapterNumber: chapter?.number ?? null,
          },
        ]
      : [];
  });
}

export async function searchStories(queryText: string, allowMature: boolean) {
  const result = await searchStoriesWithMetadata(queryText, allowMature, false);
  return result.stories;
}

export async function searchStoriesWithMetadata(
  queryText: string,
  allowMature: boolean,
  smart: boolean,
) {
  const query = queryText.trim().slice(0, 100);
  if (query.length < 2) {
    return { stories: [] as StoryCardItem[], matchedByMeaning: false, semanticUnavailable: false };
  }
  const client = await createClient();
  const safeLike = query.replace(/[\\%_]/g, "\\$&");
  const base = () => {
    let queryBuilder = client
      .from("stories")
      .select(storyColumns)
      .eq("is_published", true)
      .eq("is_hidden", false);
    queryBuilder = applyMaturity(queryBuilder, allowMature);
    return queryBuilder;
  };
  const semanticPromise = smart
    ? semanticStoryIds(query, allowMature)
      .then((ids) => ({ ids, unavailable: false }))
      .catch((error: unknown) => {
        console.error("Meaning-based story search failed:", error instanceof Error ? error.message : "unknown error");
        return { ids: [] as string[], unavailable: true };
      })
    : Promise.resolve({ ids: [] as string[], unavailable: false });
  const [titles, fullText, tags, fuzzyResult, profiles, semantic] = await Promise.all([
    base().ilike("title", `%${safeLike}%`).limit(20),
    base()
      .textSearch("search", query, { type: "websearch", config: "english" })
      .limit(24),
    base().contains("tags", [query.toLowerCase()]).limit(12),
    query.length >= 3
      ? client.rpc("search_story_titles", { search_term: query }).limit(12)
      : Promise.resolve(null),
    client
      .from("profiles")
      .select("id,username")
      .ilike("username", `%${safeLike}%`)
      .limit(12),
    semanticPromise,
  ]);
  const fuzzy = fuzzyResult
    ? fuzzyResult.error
      ? await base().ilike("title", `%${safeLike}%`).limit(12)
      : fuzzyResult
    : { data: [] as StoryRecord[] };
  const authorIds = (profiles.data ?? []).map((profile) => profile.id);
  const authors = authorIds.length
    ? await base().in("author_id", authorIds).limit(12)
    : { data: [] };

  const resultMap = new Map<string, { story: StoryRecord; rank: number }>();
  for (const row of (titles.data ?? []) as unknown as StoryRecord[]) {
    const title = row.title.toLocaleLowerCase();
    const needle = query.toLocaleLowerCase();
    resultMap.set(row.id, {
      story: row,
      rank: title === needle ? 0 : title.startsWith(needle) ? 1 : 2,
    });
  }
  for (const [rank, result] of [
    [3, fullText],
    [4, tags],
    [5, fuzzy],
    [6, authors],
  ] as const) {
    for (const row of (result.data ?? []) as unknown as StoryRecord[]) {
      if (!resultMap.has(row.id)) resultMap.set(row.id, { story: row, rank });
    }
  }
  const lexicalOrdered = [...resultMap.values()]
    .sort((a, b) => a.rank - b.rank || b.story.vote_count - a.story.vote_count)
    .map(({ story }) => story.id);

  if (smart && semantic.ids.length) {
    const missingIds = semantic.ids.filter((id) => !resultMap.has(id));
    if (missingIds.length) {
      const { data: semanticRows, error: semanticRowsError } = await base().in("id", missingIds);
      if (semanticRowsError) {
        console.error("Meaning-based story results could not be loaded:", semanticRowsError.message);
        semantic.unavailable = true;
      } else {
        for (const story of (semanticRows ?? []) as unknown as StoryRecord[]) {
          resultMap.set(story.id, { story, rank: Number.MAX_SAFE_INTEGER });
        }
      }
    }
  }

  const semanticSet = new Set(semantic.ids);
  const orderedIds = smart && !semantic.unavailable && semantic.ids.length
    ? reciprocalRankFusion(
        [
          lexicalOrdered,
          semantic.ids.filter((id) => resultMap.has(id)),
        ],
        36,
      )
    : lexicalOrdered.slice(0, 36);
  const ordered = orderedIds.flatMap((id) => {
    const result = resultMap.get(id);
    return result ? [result.story] : [];
  });
  return {
    stories: await hydrateStories(ordered),
    matchedByMeaning: orderedIds.some((id) => semanticSet.has(id)),
    semanticUnavailable: semantic.unavailable,
  };
}

export async function getSemanticSimilarStories(
  storyId: string,
  allowMature: boolean,
) {
  const ids = await similarStoryIds(storyId, allowMature);
  if (!ids.length) return [] as StoryCardItem[];
  const client = publicClient();
  const { data, error } = await storyQuery(client, allowMature).in("id", ids);
  if (error) throw new Error("Similar stories could not be loaded.");
  const storiesById = new Map(
    ((data ?? []) as unknown as StoryRecord[]).map((story) => [story.id, story]),
  );
  return hydrateStories(ids.flatMap((id) => {
    const story = storiesById.get(id);
    return story ? [story] : [];
  }));
}

export async function getGenres() {
  const client = publicClient();
  const { data } = await client
    .from("genres")
    .select("id,slug,name")
    .order("name");
  return data ?? [];
}

export async function getReaderGenreSlugs(userId: string) {
  const client = await createClient();
  const { data } = await client
    .from("profile_genres")
    .select("genre_id")
    .eq("user_id", userId);
  const ids = (data ?? []).map((entry) => entry.genre_id);
  if (!ids.length) return [] as string[];
  const { data: genres } = await client
    .from("genres")
    .select("slug")
    .in("id", ids);
  return (genres ?? []).map((genre) => genre.slug);
}

export async function getBrowseStories(
  filters: BrowseFilters,
  allowMature: boolean,
  cursor?: string | null,
) {
  const client = await createClient();
  const sort = filters.sort ?? "popular";
  const column = {
    popular: "vote_count",
    new: "published_at",
    updated: "last_chapter_at",
    rating: "rating_avg",
  }[sort];
  const cursorData = decodeCursor(cursor);
  if (sort === "popular") {
    const ranked = await getRankedBrowseStories(
      client,
      filters,
      allowMature,
      cursorData,
    );
    if (ranked) return ranked;
  }
  let query = client
    .from("stories")
    .select(storyColumns)
    .eq("is_published", true)
    .eq("is_hidden", false);
  query = applyMaturity(query, allowMature);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.minChapters)
    query = query.gte("chapter_count", filters.minChapters);
  if (filters.tag) query = query.contains("tags", [filters.tag.toLowerCase()]);
  if (sort === "new") query = query.not("published_at", "is", null);
  if (sort === "updated") query = query.not("last_chapter_at", "is", null);
  if (filters.genre) {
    const { data: genre } = await client
      .from("genres")
      .select("id")
      .eq("slug", filters.genre)
      .maybeSingle();
    if (!genre) return { stories: [], nextCursor: null };
    const { data: matches } = await client
      .from("story_genres")
      .select("story_id")
      .eq("genre_id", genre.id);
    const ids = [...new Set((matches ?? []).map((entry) => entry.story_id))];
    if (!ids.length) return { stories: [], nextCursor: null };
    query = query.in("id", ids);
  }
  if (cursorData) {
    query = query.or(
      `${column}.lt.${cursorData.value},and(${column}.eq.${cursorData.value},id.lt.${cursorData.id})`,
    );
  }
  const { data } = await query
    .order(column, { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE + 1);
  const rows = (data ?? []) as unknown as StoryRecord[];
  const hasMore = rows.length > PAGE_SIZE;
  const page = rows.slice(0, PAGE_SIZE);
  const hydrated = await hydrateStories(page);
  const last = page.at(-1);
  return {
    stories: hydrated,
    nextCursor:
      hasMore && last
        ? encodeCursor({
            value: String(last[column as keyof StoryRecord]),
            id: last.id,
          })
        : null,
  };
}

async function getRankedBrowseStories(
  client: Awaited<ReturnType<typeof createClient>>,
  filters: BrowseFilters,
  allowMature: boolean,
  initialCursor: Cursor | null,
) {
  let genreStoryIds: string[] | null = null;
  if (filters.genre) {
    const { data: genre } = await client
      .from("genres")
      .select("id")
      .eq("slug", filters.genre)
      .maybeSingle();
    if (!genre) return { stories: [], nextCursor: null };
    const { data: matches } = await client
      .from("story_genres")
      .select("story_id")
      .eq("genre_id", genre.id);
    genreStoryIds = [
      ...new Set((matches ?? []).map((entry) => entry.story_id)),
    ];
    if (!genreStoryIds.length) return { stories: [], nextCursor: null };
  }

  const found: { story: StoryRecord; score: string }[] = [];
  let position = initialCursor;
  let lastScanned: { story_id: string; score: number } | null = null;
  for (let batch = 0; batch < 10; batch++) {
    let rankingQuery = client
      .from("story_rankings_weekly")
      .select("story_id,score")
      .order("score", { ascending: false })
      .order("story_id", { ascending: false })
      .limit(RANKING_BATCH_SIZE);
    if (position) {
      rankingQuery = rankingQuery.or(
        `score.lt.${position.value},and(score.eq.${position.value},story_id.lt.${position.id})`,
      );
    }
    const { data: ranking, error } = await rankingQuery;
    if (error) return null;
    if (!ranking?.length) {
      return {
        stories: await hydrateStories(found.map(({ story }) => story)),
        nextCursor: null,
      };
    }

    lastScanned = ranking.at(-1) ?? null;
    position = lastScanned
      ? { value: String(lastScanned.score), id: lastScanned.story_id }
      : position;
    let storyQueryBuilder = client
      .from("stories")
      .select(storyColumns)
      .in(
        "id",
        ranking.map((entry) => entry.story_id),
      )
      .eq("is_published", true)
      .eq("is_hidden", false);
    storyQueryBuilder = applyMaturity(storyQueryBuilder, allowMature);
    if (filters.status)
      storyQueryBuilder = storyQueryBuilder.eq("status", filters.status);
    if (filters.minChapters) {
      storyQueryBuilder = storyQueryBuilder.gte(
        "chapter_count",
        filters.minChapters,
      );
    }
    if (filters.tag) {
      storyQueryBuilder = storyQueryBuilder.contains("tags", [
        filters.tag.toLowerCase(),
      ]);
    }
    if (genreStoryIds)
      storyQueryBuilder = storyQueryBuilder.in("id", genreStoryIds);
    const { data: stories } = await storyQueryBuilder;
    const byId = new Map(
      ((stories ?? []) as unknown as StoryRecord[]).map((story) => [
        story.id,
        story,
      ]),
    );
    for (const entry of ranking) {
      const story = byId.get(entry.story_id);
      if (story) found.push({ story, score: String(entry.score) });
      if (found.length > PAGE_SIZE) break;
    }
    if (found.length > PAGE_SIZE) break;
    if (ranking.length < RANKING_BATCH_SIZE) {
      lastScanned = null;
      break;
    }
  }

  const page = found.slice(0, PAGE_SIZE);
  const last = page.at(-1);
  return {
    stories: await hydrateStories(page.map(({ story }) => story)),
    nextCursor: last
      ? encodeCursor({ value: last.score, id: last.story.id })
      : lastScanned
        ? encodeCursor({
            value: String(lastScanned.score),
            id: lastScanned.story_id,
          })
        : null,
  };
}

function encodeCursor(cursor: Cursor) {
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

function decodeCursor(cursor?: string | null): Cursor | null {
  if (!cursor || cursor.length > 200) return null;
  try {
    const value = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    ) as Cursor;
    if (
      typeof value.value === "string" &&
      Number.isFinite(Number(value.value)) &&
      /^[0-9a-f-]{36}$/i.test(value.id) &&
      value.value.length <= 40
    ) {
      return value;
    }
  } catch {
    return null;
  }
  return null;
}

export function normalizeBrowseFilters(params: URLSearchParams): BrowseFilters {
  const status = params.get("status");
  const sort = params.get("sort");
  const chapters = Number(params.get("minChapters"));
  const validStatus = ["ongoing", "completed", "hiatus"].includes(status ?? "")
    ? (status as BrowseFilters["status"])
    : undefined;
  const validSort = ["popular", "new", "updated", "rating"].includes(sort ?? "")
    ? (sort as BrowseFilters["sort"])
    : "popular";
  const genre = params
    .get("genre")
    ?.toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 40);
  const tag = params
    .get("tag")
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, "")
    .slice(0, 40);
  return {
    genre: genre || undefined,
    tag: tag || undefined,
    status: validStatus,
    minChapters:
      Number.isInteger(chapters) && chapters > 0
        ? Math.min(chapters, 500)
        : undefined,
    sort: validSort,
  };
}
