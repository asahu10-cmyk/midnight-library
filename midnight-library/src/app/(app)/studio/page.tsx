import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { BookCover, EmptyState, GlassCard, GlowButton, Skeleton } from "@/components/glass/primitives";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const instant = false;

export default function StudioPage() {
  return (
    <AppShell>
      <Suspense fallback={<main className="mx-auto max-w-6xl space-y-4 px-4 py-10"><Skeleton className="h-10 w-48" /><Skeleton className="h-40" /><Skeleton className="h-56" /></main>}>
        <StudioContent />
      </Suspense>
    </AppShell>
  );
}

async function StudioContent() {
  await connection();
  const current = await getCurrentUser();
  const stories = current
    ? await createAdminClient().from("stories")
        .select("id,title,slug,cover_url,is_published,status,chapter_count,view_count,vote_count,follower_count,updated_at")
        .eq("author_id", current.user.id)
        .order("updated_at", { ascending: false })
    : { data: [] };
  const items = stories.data ?? [];
  return (
      <main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Writer studio</p>
            <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Your stories</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--text-muted)]">A quiet place to shape a story, write chapter by chapter, and see how readers find their way in.</p>
          </div>
          <GlowButton href="/studio/story/new">New story</GlowButton>
        </div>
        <GlassCard className="mt-6 border-[rgba(164,123,255,.25)] p-4 sm:p-5">
          <p className="text-sm leading-6 text-[var(--text-soft)]"><span className="font-semibold">A note on rights.</span> Publish only work you created or have permission to share. Your rights confirmation is saved with each story, and can be reviewed if a copyright concern is raised.</p>
        </GlassCard>
        {items.length === 0 ? (
          <div className="mt-8">
            <EmptyState title="Begin with a first page" description="Create a story to open its chapter list and writing room. Your work stays private until you choose to publish." action={<Link href="/studio/story/new" className="inline-flex min-h-11 items-center rounded-full bg-gradient-to-br from-[var(--primary-from)] to-[var(--primary-to)] px-5 font-semibold text-white shadow-[var(--glow-primary)]">Create your first story</Link>} />
          </div>
        ) : (
          <section aria-label="My stories" className="mt-8 grid gap-4">
            {items.map((story) => (
              <article key={story.id} className="glass-solid flex min-w-0 flex-col gap-4 rounded-[24px] p-4 sm:flex-row sm:items-center sm:p-5">
                <Link href={`/studio/story/${story.id}`} className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-[12px] border border-white/20" aria-label={`Manage ${story.title}`}>
                  {story.cover_url ? <Image src={story.cover_url} alt="" fill unoptimized sizes="80px" className="object-cover" /> : <BookCover title={story.title} className="h-full w-full" />}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-[family-name:var(--font-playfair)] text-xl font-semibold">{story.title}</h2>
                    <span className={`rounded-full border px-3 py-1 text-[11px] ${story.is_published ? "border-violet-300/30 bg-violet-300/10 text-violet-100" : "border-white/15 bg-white/5 text-[var(--text-muted)]"}`}>{story.is_published ? "Published" : "Draft"}</span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">{story.status === "ongoing" ? "Ongoing" : story.status === "completed" ? "Completed" : "On hiatus"} · Updated {new Date(story.updated_at).toLocaleDateString()}</p>
                  <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[var(--text-soft)]">
                    <div><dt className="sr-only">Chapters</dt><dd>{story.chapter_count} chapters</dd></div>
                    <div><dt className="sr-only">Views</dt><dd>{Number(story.view_count).toLocaleString()} views</dd></div>
                    <div><dt className="sr-only">Votes</dt><dd>{story.vote_count.toLocaleString()} votes</dd></div>
                    <div><dt className="sr-only">Followers</dt><dd>{story.follower_count.toLocaleString()} followers</dd></div>
                  </dl>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link href={`/studio/story/${story.id}`} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-sm hover:bg-white/10">Manage</Link>
                  <Link href={`/studio/story/${story.id}/analytics`} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-sm hover:bg-white/10">Analytics</Link>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
  );
}
