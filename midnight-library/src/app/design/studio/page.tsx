import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { BookCover, GlassCard, GlowButton } from "@/components/glass/primitives";

const samples = [
  { id: "10000000-0000-4000-8000-000000000001", title: "The Glass Orchard", cover: "", status: "Published", chapters: 18, views: 8421, votes: 318, followers: 206 },
  { id: "10000000-0000-4000-8000-000000000002", title: "A Map of Small Stars", cover: "", status: "Draft", chapters: 4, views: 0, votes: 0, followers: 0 },
];

export default function StudioDesignPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Writer studio · Design preview</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="font-[family-name:var(--font-playfair)] text-4xl font-semibold">Your stories</h1><p className="mt-2 max-w-xl text-sm text-[var(--text-muted)]">A quiet place to shape a story, write chapter by chapter, and see how readers find their way in.</p></div>
          <GlowButton href="/design/studio/new">New story</GlowButton>
        </div>
        <GlassCard className="mt-6 border-[rgba(164,123,255,.25)] p-4 sm:p-5"><p className="text-sm leading-6 text-[var(--text-soft)]"><strong>A note on rights.</strong> Publish only work you created or have permission to share. Your rights confirmation is saved with each story.</p></GlassCard>
        <section className="mt-8 grid gap-4" aria-label="My stories">
          {samples.map((story) => <article key={story.id} className="glass-solid flex min-w-0 flex-col gap-4 rounded-[24px] p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-[12px] border border-white/20">
              {story.cover ? <Image src={story.cover} alt="" fill sizes="80px" className="object-cover" /> : <BookCover title={story.title} className="h-full w-full" />}
            </div>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-[family-name:var(--font-playfair)] text-xl font-semibold">{story.title}</h2><span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px]">{story.status}</span></div><p className="mt-1 text-xs text-[var(--text-muted)]">Ongoing · Updated recently</p><dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs"><div><dt className="sr-only">Chapters</dt><dd>{story.chapters} chapters</dd></div><div><dt className="sr-only">Views</dt><dd>{story.views.toLocaleString()} views</dd></div><div><dt className="sr-only">Votes</dt><dd>{story.votes} votes</dd></div><div><dt className="sr-only">Followers</dt><dd>{story.followers} followers</dd></div></dl></div>
            <div className="flex gap-2"><Link href="/design/studio/manage" className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-sm">Manage</Link><Link href="/design/studio/analytics" className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-sm">Analytics</Link></div>
          </article>)}
        </section>
        <div className="mt-6 flex flex-wrap gap-3"><Link className="min-h-11 rounded-full border border-white/20 px-4 py-3 text-sm" href="/studio">Open live studio</Link><Link className="min-h-11 rounded-full border border-white/20 px-4 py-3 text-sm" href="/design/studio/editor">Preview chapter editor</Link></div>
      </main>
    </AppShell>
  );
}
