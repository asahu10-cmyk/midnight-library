import Link from "next/link";
import {
  Award,
  BookOpen,
  Flame,
  LockKeyhole,
  Sparkles,
} from "lucide-react";
import {
  EmptyState,
  SectionLabel,
} from "@/components/glass/primitives";
import { DailyGoalForm } from "@/components/stats/daily-goal-form";
import type {
  GenreCount,
  ReaderBadge,
  ReaderStats,
  ReadingDay,
} from "@/lib/queries/stats";

const donutColors = ["#A47BFF", "#875CE8", "#7046C7", "#5A36A6", "#452681", "#362064"];

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function getWeeklyDays(days: ReadingDay[]) {
  const wordsByDay = new Map(days.map(({ day, words_read }) => [day, words_read]));
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() - (6 - index));
    const key = dayKey(date);
    return {
      date: key,
      label: new Intl.DateTimeFormat("en", {
        weekday: "short",
        timeZone: "UTC",
      }).format(date),
      words: wordsByDay.get(key) ?? 0,
    };
  });
}

function WeeklyWordsChart({ days }: { days: ReadingDay[] }) {
  const week = getWeeklyDays(days);
  const maxWords = Math.max(...week.map((day) => day.words), 1);
  const chartHeight = 120;
  const chartWidth = 350;
  const barWidth = 26;
  const gap = 20;
  const totalWidth = week.length * barWidth + (week.length - 1) * gap;
  const chartX = (chartWidth - totalWidth) / 2;

  return (
    <div>
      {week.every((day) => day.words === 0) ? (
        <p className="mt-4 text-sm leading-6 text-[var(--text-muted)]">
          Your weekly word count will appear here after you read.
        </p>
      ) : (
        <>
          <svg
            className="mt-4 h-auto w-full overflow-visible"
            viewBox={`0 0 ${chartWidth} 160`}
            role="img"
            aria-labelledby="weekly-chart-title weekly-chart-description"
          >
            <title id="weekly-chart-title">Words read this week</title>
            <desc id="weekly-chart-description">
              A bar chart showing daily word totals for the last seven days.
            </desc>
            <line
              x1="8"
              y1={chartHeight + 1}
              x2={chartWidth - 8}
              y2={chartHeight + 1}
              stroke="rgba(255,255,255,.18)"
            />
            {week.map((day, index) => {
              const height = day.words
                ? Math.max(6, (day.words / maxWords) * 92)
                : 2;
              const x = chartX + index * (barWidth + gap);
              const y = chartHeight - height;
              return (
                <g key={day.date}>
                  <title>
                    {`${day.label}: ${day.words.toLocaleString()} words`}
                  </title>
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={height}
                    rx="8"
                    fill="url(#weeklyBar)"
                  />
                  <text
                    x={x + barWidth / 2}
                    y="145"
                    textAnchor="middle"
                    fill="currentColor"
                    className="text-[10px] text-[var(--text-muted)]"
                  >
                    {day.label}
                  </text>
                </g>
              );
            })}
            <defs>
              <linearGradient id="weeklyBar" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#B69AFF" />
                <stop offset="100%" stopColor="#7046C7" />
              </linearGradient>
            </defs>
          </svg>
          <ul className="sr-only">
            {week.map((day) => (
              <li key={day.date}>
                {day.label}, {day.date}: {day.words.toLocaleString()} words
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Heatmap({ days }: { days: ReadingDay[] }) {
  const wordsByDay = new Map(days.map(({ day, words_read }) => [day, words_read]));
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 363 - start.getUTCDay());
  const weeks: { date: string; words: number }[][] = [];
  const cursor = new Date(start);

  while (cursor <= today) {
    if (cursor.getUTCDay() === 0) weeks.push([]);
    const date = dayKey(cursor);
    weeks[weeks.length - 1]?.push({
      date,
      words: wordsByDay.get(date) ?? 0,
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const levelFor = (words: number) =>
    words === 0 ? 0 : words < 200 ? 1 : words < 800 ? 2 : words < 1600 ? 3 : 4;
  const levelClasses = [
    "bg-white/5",
    "bg-[#49347A]",
    "bg-[#6646A7]",
    "bg-[#845FD2]",
    "bg-[#A88DEB]",
  ];

  return (
    <div>
      <div
        className="mt-5 overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)]"
        role="group"
        aria-label="Reading activity over the past year"
        tabIndex={0}
      >
        <div className="inline-flex min-w-max items-start gap-2">
          <div
            className="grid grid-rows-7 gap-y-[3px] pt-0.5 text-[9px] leading-[10px] text-[var(--text-muted)]"
            aria-hidden="true"
          >
            <span />
            <span>Mon</span>
            <span />
            <span>Wed</span>
            <span />
            <span>Fri</span>
            <span />
          </div>
          <div className="flex gap-[3px]">
            {weeks.map((week, index) => (
              <div className="grid grid-rows-7 gap-y-[3px]" key={index}>
                {week.map(({ date, words }) => (
                  <span
                    key={date}
                    className={`size-[10px] rounded-[3px] ${levelClasses[levelFor(words)]}`}
                    title={`${date}: ${words.toLocaleString()} words`}
                    aria-label={`${date}: ${words.toLocaleString()} words`}
                    role="img"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
        <span>Each square is one day; brighter violet means more words.</span>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span>Less</span>
          {levelClasses.map((className) => (
            <span
              className={`size-[10px] rounded-[3px] ${className}`}
              key={className}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}

function GenreDonut({ genres }: { genres: GenreCount[] }) {
  const total = genres.reduce((sum, genre) => sum + genre.count, 0);
  if (!total) {
    return (
      <p className="mt-4 text-sm leading-6 text-[var(--text-muted)]">
        Genre patterns appear here as your reading history grows.
      </p>
    );
  }

  const slices = genres.reduce(
    (result, genre, index) => {
      const end = result.cursor + (genre.count / total) * 100;
      return {
        cursor: end,
        values: [
          ...result.values,
          `${donutColors[index % donutColors.length]} ${result.cursor}% ${end}%`,
        ],
      };
    },
    { cursor: 0, values: [] as string[] },
  ).values;

  return (
    <div className="mt-5 grid items-center gap-6 sm:grid-cols-[minmax(120px,160px)_1fr]">
      <div
        className="relative mx-auto grid size-36 place-items-center rounded-full"
        style={{ background: `conic-gradient(${slices.join(", ")})` }}
        role="img"
        aria-label={`Reading genres: ${genres
          .map(
            (genre) =>
              `${genre.name} ${Math.round((genre.count / total) * 100)} percent`,
          )
          .join(", ")}`}
      >
        <span className="absolute inset-[18px] grid place-items-center rounded-full bg-[var(--glass-solid)] text-center">
          <span>
            <span className="block font-[family-name:var(--font-playfair)] text-2xl font-semibold">
              {total}
            </span>
            <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              stories
            </span>
          </span>
        </span>
      </div>
      <ul className="space-y-2">
        {genres.map((genre, index) => (
          <li
            className="flex items-center justify-between gap-3 text-sm"
            key={genre.name}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: donutColors[index % donutColors.length],
                }}
              />
              <span className="truncate">{genre.name}</span>
            </span>
            <span className="shrink-0 text-[var(--text-muted)]">
              {Math.round((genre.count / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function formatEarnedDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(date));
}

function BadgeGrid({ badges }: { badges: ReaderBadge[] }) {
  return (
    <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {badges.map((badge) => {
        const Icon =
          badge.slug.includes("streak") ? Flame : badge.slug === "bookworm" ? BookOpen : Award;
        const unlocked = Boolean(badge.earnedAt);
        return (
          <li
            key={badge.id}
            className={`flex min-h-32 gap-3 rounded-2xl border p-4 ${
              unlocked
                ? "border-[rgba(255,217,138,.58)] bg-[rgba(255,217,138,.07)] shadow-[0_0_24px_rgba(255,217,138,.08)]"
                : "border-[var(--glass-border)] bg-white/[.035]"
            }`}
          >
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-full border ${
                unlocked
                  ? "border-[rgba(255,217,138,.55)] text-[var(--gold)]"
                  : "border-white/15 text-[var(--text-muted)]"
              }`}
              aria-hidden="true"
            >
              {unlocked ? <Icon size={19} /> : <LockKeyhole size={17} />}
            </span>
            <span className="min-w-0">
              <span className="block font-[family-name:var(--font-playfair)] font-semibold">
                {badge.name}
              </span>
              <span className="mt-1 block text-xs leading-5 text-[var(--text-muted)]">
                {badge.description}
              </span>
              <span className="mt-2 block text-[11px] text-[var(--text-soft)]">
                {badge.earnedAt
                  ? `Earned ${formatEarnedDate(badge.earnedAt)}`
                  : "A page still to turn"}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function StatsDashboard({
  stats,
  days,
  badges,
  genres,
}: {
  stats: ReaderStats;
  days: ReadingDay[];
  badges: ReaderBadge[];
  genres: GenreCount[];
}) {
  const levelStartXp = 50 * (stats.level - 1) ** 2;
  const nextLevelXp = 50 * stats.level ** 2;
  const levelXp = Math.max(0, stats.xp - levelStartXp);
  const xpToNext = Math.max(1, nextLevelXp - levelStartXp);
  const levelProgress = Math.min(100, (levelXp / xpToNext) * 100);
  const goalProgress = Math.min(100, (stats.todayWords / stats.goal) * 100);
  const hasActivity = stats.totalWords > 0;

  return (
    <main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <SectionLabel>Your reading life, in pages</SectionLabel>
      <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold sm:text-5xl">
        Your chronicle
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--text-muted)] sm:text-base">
        A quiet record of the words, nights, and worlds you have found here.
      </p>

      {!hasActivity && (
        <div className="mt-7">
          <EmptyState
            title="Your chronicle begins with the first page"
            description="Read a chapter to begin gathering words, nights, and the badges that mark your journey."
            action={null}
          />
        </div>
      )}

      <section
        className="mt-7 grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,.9fr)]"
        aria-label="Reading level and daily goal"
      >
        <article className="glass-solid flex flex-col items-center gap-5 p-5 text-center sm:flex-row sm:p-6 sm:text-left">
          <div
            className="progress-ring relative grid size-36 shrink-0 place-items-center"
            style={{ "--progress": `${levelProgress}%` } as React.CSSProperties}
            role="progressbar"
            aria-label={`Level ${stats.level} experience`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(levelProgress)}
          >
            <span className="relative z-10 text-center">
              <span className="block text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">
                Level
              </span>
              <span className="font-[family-name:var(--font-playfair)] text-3xl font-semibold">
                {stats.level}
              </span>
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <SectionLabel>Experience</SectionLabel>
            <p className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">
              {stats.xp.toLocaleString()} XP
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
              {Math.max(0, nextLevelXp - stats.xp).toLocaleString()} XP to level{" "}
              {stats.level + 1}. Each twenty words read adds one point to your
              chronicle.
            </p>
            <p className="mt-3 text-xs text-[var(--text-soft)]">
              {stats.totalWords.toLocaleString()} words read in all
            </p>
          </div>
        </article>

        <article className="glass-solid flex flex-col justify-between p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <SectionLabel>Today’s intention</SectionLabel>
              <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-xl font-semibold">
                Daily word goal
              </h2>
            </div>
            <div
              className="progress-ring relative grid size-20 shrink-0 place-items-center"
              style={{ "--progress": `${goalProgress}%` } as React.CSSProperties}
              role="progressbar"
              aria-label="Progress toward today’s word goal"
              aria-valuemin={0}
              aria-valuemax={stats.goal}
              aria-valuenow={Math.min(stats.todayWords, stats.goal)}
            >
              <span className="relative z-10 text-xs font-semibold">
                {Math.round(goalProgress)}%
              </span>
            </div>
          </div>
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            <span className="font-semibold text-[var(--text)]">
              {stats.todayWords.toLocaleString()}
            </span>{" "}
            of {stats.goal.toLocaleString()} words today
          </p>
          <Link
            href="#goal-setting"
            className="mt-4 inline-flex min-h-11 items-center self-start rounded-full border border-[var(--glass-border)] bg-white/5 px-4 text-sm font-medium hover:border-white/40"
          >
            Adjust your goal
          </Link>
        </article>
      </section>

      <section className="glass-solid mt-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <SectionLabel>One page at a time</SectionLabel>
            <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">
              Night streak
            </h2>
          </div>
          <p className="inline-flex items-center gap-2 text-sm text-[var(--text-soft)]">
            <Flame size={17} aria-hidden="true" />
            <span>
              {stats.streak} {stats.streak === 1 ? "night" : "nights"} in a row
            </span>
          </p>
        </div>
        <Heatmap days={days} />
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="glass-solid min-w-0 p-5 sm:p-6">
          <SectionLabel>The last seven days</SectionLabel>
          <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">
            Words read
          </h2>
          <WeeklyWordsChart days={days} />
        </article>
        <article className="glass-solid min-w-0 p-5 sm:p-6">
          <SectionLabel>Worlds you return to</SectionLabel>
          <h2 className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold">
            Reading genres
          </h2>
          <GenreDonut genres={genres} />
        </article>
      </section>

      <section
        id="goal-setting"
        className="glass-solid mt-4 p-5 sm:p-6"
        aria-labelledby="goal-setting-title"
      >
        <SectionLabel>A pace that feels like yours</SectionLabel>
        <h2
          id="goal-setting-title"
          className="mt-2 font-[family-name:var(--font-playfair)] text-2xl font-semibold"
        >
          Set your daily goal
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">
          A small, steady intention can make room for a story in any kind of
          day.
        </p>
        <DailyGoalForm goal={stats.goal} />
      </section>

      <section className="glass-solid mt-4 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full border border-white/15 bg-white/5 text-[var(--text-soft)]">
            <Sparkles size={18} aria-hidden="true" />
          </span>
          <div>
            <SectionLabel>Small milestones</SectionLabel>
            <h2 className="mt-1 font-[family-name:var(--font-playfair)] text-2xl font-semibold">
              Badges
            </h2>
          </div>
        </div>
        {badges.length ? (
          <BadgeGrid badges={badges} />
        ) : (
          <p className="mt-4 text-sm text-[var(--text-muted)]">
            Your next milestone will find its way here.
          </p>
        )}
      </section>

      <p className="sr-only">
        {badges.filter((badge) => badge.earnedAt).length} of {badges.length}{" "}
        badges earned.
      </p>
    </main>
  );
}
