import { connection } from "next/server";
import { AdminActionForm } from "@/components/admin/action-form";
import { AdminNav } from "@/components/admin/admin-nav";
import { toggleFeaturedAction } from "@/lib/actions/moderation";
import { getModeratorContext } from "@/lib/supabase/moderation";

export default async function FeaturedPage() {
  await connection();
  const current = await getModeratorContext();
  if (!current) return null;
  const { data: stories } = await current.admin.from("stories")
    .select("id,title,slug,is_featured,updated_at,profiles(username,display_name)")
    .eq("is_published", true)
    .order("is_featured", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(100);
  return (
    <main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Editor&apos;s picks</p>
      <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Featured stories</h1>
      <AdminNav />
      <section className="mt-8 grid gap-3" aria-label="Published stories">
        {(stories ?? []).map((story) => {
          const author = Array.isArray(story.profiles) ? story.profiles[0] : story.profiles;
          return (
            <article key={story.id} className="glass-solid flex flex-wrap items-center justify-between gap-4 rounded-[24px] p-4 sm:p-5">
              <div className="min-w-0">
                <h2 className="break-words font-[family-name:var(--font-playfair)] text-xl font-semibold">{story.title}</h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">by {author?.display_name || author?.username || "Unknown author"} · {story.is_featured ? "Featured" : "Not featured"}</p>
              </div>
              <AdminActionForm action={toggleFeaturedAction} buttonLabel={story.is_featured ? "Remove from picks" : "Feature story"} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="storyId" value={story.id} />
                <input type="hidden" name="featured" value={String(!story.is_featured)} />
              </AdminActionForm>
            </article>
          );
        })}
        {!stories?.length && <p className="glass-solid rounded-[24px] p-6 text-sm text-[var(--text-muted)]">There are no published stories to feature.</p>}
      </section>
    </main>
  );
}
