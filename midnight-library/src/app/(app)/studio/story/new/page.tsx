import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard, Skeleton } from "@/components/glass/primitives";
import { StoryForm } from "@/components/studio/story-form";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const instant = false;

export default function NewStoryPage() {
  return (
    <AppShell>
      <Suspense fallback={<main className="mx-auto max-w-3xl space-y-4 px-4 py-10"><Skeleton className="h-10 w-64" /><Skeleton className="h-96" /></main>}>
        <NewStoryContent />
      </Suspense>
    </AppShell>
  );
}

async function NewStoryContent() {
  await connection();
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const { data: genres } = await createAdminClient().from("genres").select("id,slug,name").order("name");
  return (
      <main className="page-enter mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Writer studio · New story</p>
        <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Make room for a story</h1>
        <GlassCard className="mt-5 p-4">
          <p className="text-sm leading-6 text-[var(--text-soft)]">Start with the details readers use to discover your work. Your story will remain a draft until you publish it.</p>
        </GlassCard>
        <div className="mt-6">
          <StoryForm userId={current.user.id} genres={genres ?? []} selectedGenres={[]} />
        </div>
      </main>
  );
}
