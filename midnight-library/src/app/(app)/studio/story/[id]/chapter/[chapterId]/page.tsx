import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChapterEditor } from "@/components/studio/chapter-editor";
import { Skeleton } from "@/components/glass/primitives";
import { getCurrentUser } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { aiConfig } from "@/lib/ai/config";

export const instant = false;

export default function EditChapterPage({
  params,
}: {
  params: Promise<{ id: string; chapterId: string }>;
}) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl space-y-4 px-4 py-10"><Skeleton className="h-12" /><Skeleton className="h-[60vh]" /></main>}>
      <EditChapterContent params={params} />
    </Suspense>
  );
}

async function EditChapterContent({
  params,
}: {
  params: Promise<{ id: string; chapterId: string }>;
}) {
  await connection();
  const { id, chapterId } = await params;
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  const admin = createAdminClient();
  const [{ data: story }, { data: chapter }] = await Promise.all([
    admin.from("stories").select("id,title,slug,is_published,author_id").eq("id", id).maybeSingle(),
    admin.from("chapters")
      .select("id,story_id,title,content,content_html,author_note,status,scheduled_for,updated_at,number,word_count,ai_assisted")
      .eq("id", chapterId).eq("story_id", id).maybeSingle(),
  ]);
  if (!story || story.author_id !== current.user.id || !chapter) notFound();
  return <ChapterEditor story={story} chapter={chapter} aiEnabled={aiConfig.enabled} />;
}
