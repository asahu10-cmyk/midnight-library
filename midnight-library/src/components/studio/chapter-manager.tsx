"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, BarChart3, BookOpen, GripVertical, Plus, Settings2, Sparkles, Trash2 } from "lucide-react";
import { BookCover, GlassCard } from "@/components/glass/primitives";
import { rebuildStoryMemoryAction } from "@/lib/actions/ai";
import {
  createChapterAction,
  deleteChapterAction,
  reorderChaptersAction,
  setStoryPublishedAction,
} from "@/lib/actions/studio";

export type StudioChapter = {
  id: string;
  number: number;
  title: string;
  status: "draft" | "scheduled" | "published";
  word_count: number;
  scheduled_for: string | null;
  view_count: number;
  vote_count: number;
};

export function ChapterManager({
  story,
  chapters: initialChapters,
  aiEnabled,
}: {
  story: { id: string; title: string; cover_url: string | null; is_published: boolean; slug: string };
  chapters: StudioChapter[];
  aiEnabled: boolean;
}) {
  const [chapters, setChapters] = useState(initialChapters);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const router = useRouter();

  function reorder(fromId: string, toId: string) {
    if (fromId === toId) return;
    const from = chapters.findIndex((chapter) => chapter.id === fromId);
    const to = chapters.findIndex((chapter) => chapter.id === toId);
    if (from < 0 || to < 0) return;
    const next = [...chapters];
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    setChapters(next.map((chapter, index) => ({ ...chapter, number: index + 1 })));
    startTransition(async () => {
      const result = await reorderChaptersAction(story.id, next.map(({ id }) => id));
      setMessage(result.error ?? result.success ?? "");
      if (result.error) setChapters(chapters);
      else router.refresh();
    });
  }

  return (
    <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
      <section className="min-w-0">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Chapter manager</p>
            <h2 className="mt-1 font-[family-name:var(--font-playfair)] text-2xl font-semibold">The chapter list</h2>
          </div>
          <button
            type="button"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-br from-[var(--primary-from)] to-[var(--primary-to)] px-4 text-sm font-semibold shadow-[var(--glow-primary)]"
            disabled={pending}
            onClick={() => startTransition(async () => {
              const result = await createChapterAction(story.id);
              if (result.chapterId) router.push(`/studio/story/${story.id}/chapter/${result.chapterId}`);
              else setMessage(result.error ?? "A chapter could not be created.");
            })}
          ><Plus size={17} /> New chapter</button>
        </div>
        <p className="mb-3 text-xs text-[var(--text-muted)]">Drag chapters to reorder, or use the arrow controls to move them accessibly.</p>
        {chapters.length ? (
          <ol className="space-y-3">
            {chapters.map((chapter, index) => (
              <li
                key={chapter.id}
                draggable={!pending}
                onDragStart={() => setDraggedId(chapter.id)}
                onDragEnd={() => setDraggedId(null)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => { if (draggedId) reorder(draggedId, chapter.id); setDraggedId(null); }}
                className={`glass-solid flex min-w-0 flex-wrap items-center gap-3 rounded-[22px] p-3 sm:flex-nowrap sm:p-4 ${draggedId === chapter.id ? "opacity-50" : ""}`}
              >
                <GripVertical aria-hidden="true" size={18} className="hidden shrink-0 text-[var(--text-muted)] sm:block" />
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/5 font-[family-name:var(--font-playfair)] text-sm">{chapter.number}</span>
                <Link href={`/studio/story/${story.id}/chapter/${chapter.id}`} className="min-w-0 flex-[1_1_calc(100%-3.25rem)] rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--gold)] sm:flex-1">
                  <span className="block truncate font-medium">{chapter.title}</span>
                  <span className="mt-1 block text-xs text-[var(--text-muted)]">{chapter.word_count.toLocaleString()} words · {chapter.view_count.toLocaleString()} views · {chapter.vote_count.toLocaleString()} votes</span>
                  <span className={`mt-1 inline-flex rounded-full border px-2.5 py-1 text-[10px] capitalize sm:hidden ${chapter.status === "published" ? "border-violet-300/30 bg-violet-300/10" : chapter.status === "scheduled" ? "border-white/20 bg-white/10" : "border-white/10 bg-white/5 text-[var(--text-muted)]"}`}>
                    {chapter.status === "scheduled" && chapter.scheduled_for ? `Scheduled · ${new Date(chapter.scheduled_for).toLocaleDateString()}` : chapter.status}
                  </span>
                </Link>
                <span className={`hidden rounded-full border px-3 py-1 text-[11px] capitalize sm:inline-flex ${chapter.status === "published" ? "border-violet-300/30 bg-violet-300/10" : chapter.status === "scheduled" ? "border-white/20 bg-white/10" : "border-white/10 bg-white/5 text-[var(--text-muted)]"}`}>
                  {chapter.status === "scheduled" && chapter.scheduled_for ? `Scheduled · ${new Date(chapter.scheduled_for).toLocaleDateString()}` : chapter.status}
                </span>
                <div className="flex w-full shrink-0 justify-end border-t border-white/10 pt-2 sm:w-auto sm:border-0 sm:pt-0">
                  <button type="button" aria-label={`Move ${chapter.title} up`} disabled={pending || index === 0} onClick={() => reorder(chapter.id, chapters[index - 1]!.id)} className="grid size-10 place-items-center rounded-full hover:bg-white/10 disabled:opacity-30"><ArrowUp size={16} /></button>
                  <button type="button" aria-label={`Move ${chapter.title} down`} disabled={pending || index === chapters.length - 1} onClick={() => reorder(chapter.id, chapters[index + 1]!.id)} className="grid size-10 place-items-center rounded-full hover:bg-white/10 disabled:opacity-30"><ArrowDown size={16} /></button>
                  <button type="button" aria-label={`Delete ${chapter.title}`} disabled={pending} onClick={() => {
                    if (!window.confirm(`Delete “${chapter.title}”? This cannot be undone.`)) return;
                    startTransition(async () => {
                      const result = await deleteChapterAction(story.id, chapter.id);
                      setMessage(result.error ?? result.success ?? "");
                      if (!result.error) {
                        setChapters((rows) => rows.filter((row) => row.id !== chapter.id).map((row, i) => ({ ...row, number: i + 1 })));
                        router.refresh();
                      }
                    });
                  }} className="grid size-10 place-items-center rounded-full text-[var(--text-muted)] hover:bg-red-400/10 hover:text-red-100 disabled:opacity-30"><Trash2 size={16} /></button>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="glass rounded-[24px] p-8 text-center">
            <BookOpen className="mx-auto text-[var(--text-muted)]" />
            <p className="mt-3 font-[family-name:var(--font-playfair)] text-xl">Your opening chapter is waiting</p>
            <p className="mt-2 text-sm text-[var(--text-muted)]">Create a chapter to begin writing. It will stay private until you publish it.</p>
          </div>
        )}
        {message && <p className="mt-3 text-sm text-[var(--text-soft)]" role="status">{message}</p>}
      </section>
      <aside className="space-y-3">
        <GlassCard className="p-4">
          <div className="relative mx-auto mb-4 aspect-[2/3] w-28 overflow-hidden rounded-[12px] border border-white/20">
            {story.cover_url ? <Image src={story.cover_url} alt="" fill unoptimized sizes="112px" className="object-cover" /> : <BookCover title={story.title} className="h-full w-full" />}
          </div>
          <h2 className="text-center font-[family-name:var(--font-playfair)] text-lg font-semibold">{story.title}</h2>
          <p className="mt-1 text-center text-xs text-[var(--text-muted)]">{story.is_published ? "Readers can find this story" : "Only you can see this story"}</p>
          <StoryVisibility storyId={story.id} isPublished={story.is_published} />
          <Link href={`/studio/story/${story.id}/edit`} className="mt-2 flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/20 text-sm hover:bg-white/10"><Settings2 size={16} /> Story details</Link>
          <Link href={`/studio/story/${story.id}/analytics`} className="mt-2 flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/20 text-sm hover:bg-white/10"><BarChart3 size={16} /> Analytics</Link>
          {aiEnabled && (
            <button type="button" disabled={pending} onClick={() => startTransition(async () => {
              const result = await rebuildStoryMemoryAction(story.id);
              setMessage(result.error ?? result.success ?? "");
            })} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-white/20 text-sm hover:bg-white/10 disabled:opacity-50">
              <Sparkles size={16} /> Rebuild story memory
            </button>
          )}
          {story.is_published && <Link href={`/story/${story.slug}`} className="mt-2 flex min-h-11 items-center justify-center rounded-full text-sm text-[var(--text-muted)] hover:text-white">View public story</Link>}
        </GlassCard>
      </aside>
    </div>
  );
}

function StoryVisibility({ storyId, isPublished }: { storyId: string; isPublished: boolean }) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <>
      <button type="button" disabled={pending} onClick={() => startTransition(async () => {
        const result = await setStoryPublishedAction(storyId, !isPublished);
        setMessage(result.error ?? result.success ?? "");
        if (!result.error) router.refresh();
      })} className={`mt-4 flex min-h-11 w-full items-center justify-center rounded-full px-4 text-sm font-semibold ${isPublished ? "border border-white/20 hover:bg-white/10" : "bg-gradient-to-br from-[var(--primary-from)] to-[var(--primary-to)] shadow-[var(--glow-primary)]"}`}>
        {pending ? "Updating…" : isPublished ? "Unpublish story" : "Publish story"}
      </button>
      {message && <p className="mt-2 text-xs text-[var(--text-muted)]" role="status">{message}</p>}
    </>
  );
}
