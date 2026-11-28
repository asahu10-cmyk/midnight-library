import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { GlassCard } from "@/components/glass/primitives";
import { StoryForm } from "@/components/studio/story-form";

const genres = [
  { id: 1, slug: "fantasy", name: "Fantasy" }, { id: 2, slug: "romance", name: "Romance" },
  { id: 3, slug: "sci-fi", name: "Science Fiction" }, { id: 4, slug: "mystery", name: "Mystery & Thriller" },
  { id: 5, slug: "horror", name: "Horror" }, { id: 6, slug: "drama", name: "Drama" },
];

export default function NewStoryDesignPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <AppShell>
      <main className="page-enter mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Writer studio · New story</p>
        <h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">Make room for a story</h1>
        <GlassCard className="mt-5 p-4"><p className="text-sm leading-6 text-[var(--text-soft)]">Start with the details readers use to discover your work. Your story will remain a draft until you choose to publish it.</p></GlassCard>
        <div className="mt-6"><StoryForm userId="10000000-0000-4000-8000-000000000000" genres={genres} selectedGenres={[1]} /></div>
      </main>
    </AppShell>
  );
}
