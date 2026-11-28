import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/glass/primitives";
import { StoryForm } from "@/components/studio/story-form";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const instant = false;

export default function EditStoryPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <AppShell>
      <Suspense fallback={<main className="mx-auto max-w-3xl space-y-4 px-4 py-10"><Skeleton className="h-10 w-48" /><Skeleton className="h-96" /></main>}>
        <EditStoryContent params={params} />
      </Suspense>
    </AppShell>
  );
}

async function EditStoryContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const admin = createAdminClient();
  const [{ data: story }, { data: genres }, { data: joins }] = await Promise.all([
    admin.from("stories").select("id,title,blurb,cover_url,language,status,maturity,tags,author_id").eq("id", id).maybeSingle(),
    admin.from("genres").select("id,slug,name").order("name"),
    admin.from("story_genres").select("genre_id").eq("story_id", id),
  ]);
  if (!story || story.author_id !== current.user.id) notFound();
  return (
      <main className="page-enter mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <Link href={`/studio/story/${id}`} className="text-sm text-[var(--text-muted)] hover:text-white">← Chapter manager</Link>
        <h1 className="mt-4 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Story details</h1>
        <div className="mt-6"><StoryForm userId={current.user.id} genres={genres ?? []} story={story} selectedGenres={(joins ?? []).map(({ genre_id }) => genre_id)} /></div>
      </main>
  );
}
