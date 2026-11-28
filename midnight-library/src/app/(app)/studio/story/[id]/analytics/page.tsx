import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard, Skeleton } from "@/components/glass/primitives";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const instant = false;

export default function StoryAnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <AppShell>
      <Suspense fallback={<main className="mx-auto max-w-5xl space-y-4 px-4 py-10"><Skeleton className="h-10 w-64" /><Skeleton className="h-36" /><Skeleton className="h-56" /></main>}>
        <StoryAnalyticsContent params={params} />
      </Suspense>
    </AppShell>
  );
}

async function StoryAnalyticsContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const admin = createAdminClient();
  const { data: story } = await admin.from("stories")
    .select("id,title,slug,author_id,follower_count").eq("id", id).maybeSingle();
  if (!story || story.author_id !== current.user.id) notFound();
  const { data: chapters } = await admin.from("chapters")
    .select("id,number,title,status,view_count,vote_count,comment_count")
    .eq("story_id", story.id).eq("status", "published").order("view_count", { ascending: false });
  const rows = chapters ?? [];
  const maxViews = Math.max(1, ...rows.map((chapter) => Number(chapter.view_count)));
  const totalViews = rows.reduce((sum, chapter) => sum + Number(chapter.view_count), 0);
  const totalVotes = rows.reduce((sum, chapter) => sum + chapter.vote_count, 0);
  const totalComments = rows.reduce((sum, chapter) => sum + chapter.comment_count, 0);
  return (
      <main className="page-enter mx-auto max-w-5xl px-4 py-8 sm:py-12">
        <Link href={`/studio/story/${story.id}`} className="text-sm text-[var(--text-muted)] hover:text-white">← Chapter manager</Link>
        <p className="mt-4 text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Writer studio · Analytics</p>
        <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">{story.title}</h1>
        <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Story analytics overview">
          <Stat label="Views" value={totalViews} />
          <Stat label="Votes" value={totalVotes} />
          <Stat label="Comments" value={totalComments} />
          <Stat label="Followers" value={story.follower_count} />
        </section>
        <GlassCard className="mt-6 p-5 sm:p-7">
          <h2 className="font-[family-name:var(--font-playfair)] text-2xl font-semibold">Chapter reach</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Views, votes, and comments for each published chapter.</p>
          {rows.length ? (
            <div className="mt-6 space-y-4">
              {rows.map((chapter) => (
                <div key={chapter.id} className="grid gap-2 sm:grid-cols-[minmax(120px,1fr)_2fr_auto] sm:items-center sm:gap-4">
                  <p className="truncate text-sm"><span className="text-[var(--text-muted)]">{chapter.number}.</span> {chapter.title}</p>
                  <div className="h-3 overflow-hidden rounded-full bg-white/10" role="img" aria-label={`${chapter.title}: ${Number(chapter.view_count).toLocaleString()} views`}>
                    <span className="block h-full rounded-full bg-gradient-to-r from-[var(--primary-from)] to-[var(--gold)]" style={{ width: `${Math.max(3, Number(chapter.view_count) / maxViews * 100)}%` }} />
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">{Number(chapter.view_count).toLocaleString()} views · {chapter.vote_count} votes · {chapter.comment_count} comments</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-6 rounded-2xl bg-white/[0.04] p-5 text-sm text-[var(--text-muted)]">Chapter analytics will appear after readers discover your published work.</p>
          )}
        </GlassCard>
        {rows.length > 0 && (
          <GlassCard className="mt-6 overflow-hidden p-0">
            <h2 className="px-5 pt-5 font-[family-name:var(--font-playfair)] text-xl font-semibold">Top chapters</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-white/[0.04] text-xs uppercase tracking-wide text-[var(--text-muted)]">
                  <tr><th scope="col" className="px-5 py-3">Chapter</th><th scope="col" className="px-4 py-3">Views</th><th scope="col" className="px-4 py-3">Votes</th><th scope="col" className="px-4 py-3">Comments</th></tr>
                </thead>
                <tbody>{rows.map((chapter, index) => <tr key={chapter.id} className="border-t border-white/10"><th scope="row" className="px-5 py-3 font-medium">{index === 0 ? "Top · " : ""}{chapter.number}. {chapter.title}</th><td className="px-4 py-3">{Number(chapter.view_count).toLocaleString()}</td><td className="px-4 py-3">{chapter.vote_count}</td><td className="px-4 py-3">{chapter.comment_count}</td></tr>)}</tbody>
              </table>
            </div>
          </GlassCard>
        )}
      </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <GlassCard className="p-4"><p className="text-xs uppercase tracking-[0.15em] text-[var(--text-muted)]">{label}</p><p className="mt-2 font-[family-name:var(--font-playfair)] text-3xl font-semibold">{Number(value).toLocaleString()}</p></GlassCard>;
}
