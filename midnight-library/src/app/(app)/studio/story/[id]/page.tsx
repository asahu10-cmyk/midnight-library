import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ChapterManager, type StudioChapter } from "@/components/studio/chapter-manager";
import { Skeleton } from "@/components/glass/primitives";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { aiConfig } from "@/lib/ai/config";
import { VoiceMemoryPanel } from "@/components/studio/voice-memory-panel";

export const instant = false;

export default function ManageStoryPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <AppShell>
      <Suspense fallback={<main className="mx-auto max-w-6xl space-y-4 px-4 py-10"><Skeleton className="h-10 w-56" /><Skeleton className="h-64" /></main>}>
        <ManageStoryContent params={params} />
      </Suspense>
    </AppShell>
  );
}

async function ManageStoryContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const admin = createAdminClient();
  const { data: story } = await admin.from("stories")
    .select("id,title,slug,cover_url,is_published,status,author_id")
    .eq("id", id).maybeSingle();
  if (!story || story.author_id !== current.user.id) notFound();
  const { data: chapters } = await admin.from("chapters")
    .select("id,number,title,status,word_count,scheduled_for,view_count,vote_count")
    .eq("story_id", story.id).order("number", { ascending: true });
  const { data: bible, error: bibleError } = aiConfig.enabled
    ? await admin.from("story_bible")
      .select("author_notes,world_notes,characters,style_profile")
      .eq("story_id", story.id)
      .maybeSingle()
    : { data: null, error: null };
  if (bibleError) throw new Error("Story voice and memory could not be loaded.");

  return (
      <main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-12">
        <Link href="/studio" className="text-sm text-[var(--text-muted)] hover:text-white">← Your stories</Link>
        <div className="mt-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Writer studio · Story</p>
          <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">{story.title}</h1>
        </div>
        <ChapterManager story={story} chapters={(chapters ?? []) as StudioChapter[]} aiEnabled={aiConfig.enabled} />
        {aiConfig.enabled && <VoiceMemoryPanel
          storyId={story.id}
          authorNotes={bible?.author_notes ?? ""}
          worldNotes={bible?.world_notes ?? ""}
          characters={bible?.characters ?? []}
          styleProfile={bible?.style_profile ?? {}}
        />}
      </main>
  );
}
