import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChapterEditor } from "@/components/studio/chapter-editor";
import { Skeleton } from "@/components/glass/primitives";

export default function ChapterEditorDesignPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Suspense fallback={<main className="mx-auto max-w-3xl space-y-4 px-4 py-10"><Skeleton className="h-12" /><Skeleton className="h-[60vh]" /></main>}><ChapterEditor
    story={{ id: "10000000-0000-4000-8000-000000000001", title: "The Glass Orchard", slug: "the-glass-orchard", is_published: true }}
    chapter={{
      id: "20000000-0000-4000-8000-000000000001",
      story_id: "10000000-0000-4000-8000-000000000001",
      title: "Where the trees remember",
      content: { type: "doc", content: [
        { type: "paragraph", content: [{ type: "text", text: "At the edge of the orchard, every branch held a different hour of the night." }] },
        { type: "paragraph", content: [{ type: "text", text: "Mara had come looking for a map. The trees offered her a memory instead." }] },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "A door in the roots" }] },
        { type: "paragraph", content: [{ type: "text", text: "She touched the silver bark and heard a voice speak her name." }] },
      ] },
      content_html: "",
      author_note: "Thank you for finding your way here.",
      status: "draft",
      scheduled_for: null,
      updated_at: "2026-01-01T00:00:00.000Z",
      number: 1,
      word_count: 36,
      ai_assisted: false,
    }}
    aiEnabled
  /></Suspense>;
}
