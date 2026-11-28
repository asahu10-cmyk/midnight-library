import Link from "next/link";
import { ProgressRing, SectionLabel } from "@/components/glass/primitives";
import type { ReaderStats } from "@/lib/queries/stats";

export function HomeGoalRing({ stats }: { stats: ReaderStats }) {
  const progress = Math.min(100, (stats.todayWords / stats.goal) * 100);
  return (
    <Link
      href="/stats"
      className="glass-solid flex min-h-28 items-center gap-4 p-4 transition-shadow hover:shadow-[0_0_24px_rgba(140,90,255,.2)] sm:min-w-64"
      aria-label={`Today's reading goal: ${stats.todayWords.toLocaleString()} of ${stats.goal.toLocaleString()} words. Open stats.`}
    >
      <ProgressRing value={Math.round(progress)} size={76} label="Today’s reading goal" />
      <div className="min-w-0">
        <SectionLabel>Today’s words</SectionLabel>
        <span className="mt-1 block font-[family-name:var(--font-playfair)] text-lg font-semibold">
          {stats.todayWords.toLocaleString()} / {stats.goal.toLocaleString()}
        </span>
        <span className="mt-1 block text-xs text-[var(--text-muted)]">
          Your daily intention
        </span>
      </div>
    </Link>
  );
}
