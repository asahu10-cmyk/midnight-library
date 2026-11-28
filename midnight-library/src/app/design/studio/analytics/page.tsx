import { notFound } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/glass/primitives";

const chapters = [
  { number: 1, title: "Where the trees remember", views: 2840, votes: 46, comments: 28 },
  { number: 2, title: "A door made of rain", views: 1930, votes: 38, comments: 16 },
  { number: 3, title: "The long way home", views: 1180, votes: 24, comments: 11 },
];

export default function StoryAnalyticsDesignPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  const max = chapters[0]!.views;
  return <AppShell><main className="page-enter mx-auto max-w-5xl px-4 py-8 sm:py-12"><Link href="/design/studio/manage" className="text-sm text-[var(--text-muted)]">← Chapter manager</Link><p className="mt-4 text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Writer studio · Analytics</p><h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">The Glass Orchard</h1><section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Story analytics overview">{[["Views","5,950"],["Votes","108"],["Comments","55"],["Followers","206"]].map(([label,value])=><GlassCard key={label} className="p-4"><p className="text-xs uppercase tracking-[0.15em] text-[var(--text-muted)]">{label}</p><p className="mt-2 font-[family-name:var(--font-playfair)] text-3xl font-semibold">{value}</p></GlassCard>)}</section><GlassCard className="mt-6 p-5 sm:p-7"><h2 className="font-[family-name:var(--font-playfair)] text-2xl font-semibold">Chapter reach</h2><p className="mt-1 text-sm text-[var(--text-muted)]">Views, votes, and comments for each published chapter.</p><div className="mt-6 space-y-5">{chapters.map((chapter)=><div key={chapter.number} className="grid gap-2 sm:grid-cols-[minmax(120px,1fr)_2fr_auto] sm:items-center sm:gap-4"><p className="truncate text-sm">{chapter.number}. {chapter.title}</p><div className="h-3 overflow-hidden rounded-full bg-white/10" role="img" aria-label={`${chapter.title}: ${chapter.views} views`}><span className="block h-full rounded-full bg-gradient-to-r from-[var(--primary-from)] to-[var(--gold)]" style={{width:`${chapter.views/max*100}%`}} /></div><p className="text-xs text-[var(--text-muted)]">{chapter.views.toLocaleString()} views · {chapter.votes} votes · {chapter.comments} comments</p></div>)}</div></GlassCard><p className="mt-5 text-center text-xs text-[var(--text-muted)]">Development preview with sample figures; live analytics are available on each story.</p></main></AppShell>;
}
