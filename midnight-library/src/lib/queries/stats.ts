import "server-only";

import { createClient } from "@/lib/supabase/server";

export type ReaderStats = {
  totalWords: number;
  xp: number;
  level: number;
  streak: number;
  todayWords: number;
  goal: number;
};

export type ReadingDay = {
  day: string;
  words_read: number;
  minutes: number;
};

export type ReaderBadge = {
  id: number;
  slug: string;
  name: string;
  description: string;
  earnedAt: string | null;
};

export type GenreCount = {
  name: string;
  count: number;
};

function numberValue(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseStats(value: unknown, goalFallback = 1000): ReaderStats {
  const stats =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  return {
    totalWords: numberValue(stats.total_words),
    xp: numberValue(stats.xp),
    level: Math.max(1, numberValue(stats.level, 1)),
    streak: numberValue(stats.streak),
    todayWords: numberValue(stats.today_words),
    goal: Math.max(100, numberValue(stats.goal, goalFallback)),
  };
}

export async function getMyStats(goalFallback = 1000): Promise<ReaderStats> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_stats");
  if (error) {
    console.error("Reader stats query failed:", error.message);
    throw new Error("Your reading stats could not be loaded.");
  }
  return parseStats(data, goalFallback);
}

export async function getStatsDashboard(
  userId: string,
  goalFallback = 1000,
) {
  const supabase = await createClient();
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 363);
  const sinceDate = since.toISOString().slice(0, 10);

  const [statsResult, daysResult, badgesResult, earnedResult, progressResult] =
    await Promise.all([
      supabase.rpc("my_stats"),
      supabase
        .from("reading_days")
        .select("day,words_read,minutes")
        .eq("user_id", userId)
        .gte("day", sinceDate)
        .order("day"),
      supabase.from("badges").select("id,slug,name,description").order("id"),
      supabase
        .from("user_badges")
        .select("badge_id,earned_at")
        .eq("user_id", userId),
      supabase.from("reading_progress").select("story_id").eq("user_id", userId),
    ]);

  const queryError = [
    statsResult.error,
    daysResult.error,
    badgesResult.error,
    earnedResult.error,
    progressResult.error,
  ].find(Boolean);
  if (queryError) {
    console.error("Stats dashboard query failed:", queryError.message);
    throw new Error("Your reading stats could not be loaded.");
  }

  const earned = new Map(
    (earnedResult.data ?? []).map((badge) => [badge.badge_id, badge.earned_at]),
  );
  const badges: ReaderBadge[] = (badgesResult.data ?? []).map((badge) => ({
    ...badge,
    earnedAt: earned.get(badge.id) ?? null,
  }));
  const storyIds = [...new Set((progressResult.data ?? []).map((row) => row.story_id))];
  let genres: GenreCount[] = [];

  if (storyIds.length) {
    const { data: storyGenreRows, error: storyGenreError } = await supabase
      .from("story_genres")
      .select("genre_id,story_id")
      .in("story_id", storyIds);
    if (storyGenreError) {
      console.error("Reading genres query failed:", storyGenreError.message);
      throw new Error("Your reading stats could not be loaded.");
    }

    const genreIds = [
      ...new Set((storyGenreRows ?? []).map((row) => row.genre_id)),
    ];
    if (genreIds.length) {
      const { data: genreRows, error: genreError } = await supabase
        .from("genres")
        .select("id,name")
        .in("id", genreIds);
      if (genreError) {
        console.error("Reading genres query failed:", genreError.message);
        throw new Error("Your reading stats could not be loaded.");
      }

      const nameById = new Map((genreRows ?? []).map((genre) => [genre.id, genre.name]));
      const storyCountByGenre = new Map<number, number>();
      for (const row of storyGenreRows ?? []) {
        storyCountByGenre.set(
          row.genre_id,
          (storyCountByGenre.get(row.genre_id) ?? 0) + 1,
        );
      }
      genres = [...storyCountByGenre.entries()]
        .map(([id, count]) => ({
          name: nameById.get(id) ?? "Other",
          count,
        }))
        .sort((a, b) => b.count - a.count);
    }
  }

  return {
    stats: parseStats(statsResult.data, goalFallback),
    days: (daysResult.data ?? []) as ReadingDay[],
    badges,
    genres,
  };
}
