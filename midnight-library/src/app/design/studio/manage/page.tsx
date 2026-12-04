import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { ChapterManager, type StudioChapter } from "@/components/studio/chapter-manager";
import { VoiceMemoryPanel } from "@/components/studio/voice-memory-panel";

const story = {
  id: "10000000-0000-4000-8000-000000000001",
  title: "The Glass Orchard",
  slug: "the-glass-orchard",
  cover_url: null,
  is_published: true,
};
const chapters: StudioChapter[] = [
  { id: "20000000-0000-4000-8000-000000000001", number: 1, title: "Where the trees remember", status: "published", word_count: 1420, scheduled_for: null, view_count: 2840, vote_count: 46 },
  { id: "20000000-0000-4000-8000-000000000002", number: 2, title: "A door made of rain", status: "published", word_count: 1860, scheduled_for: null, view_count: 1930, vote_count: 38 },
  { id: "20000000-0000-4000-8000-000000000003", number: 3, title: "The long way home", status: "draft", word_count: 510, scheduled_for: null, view_count: 0, vote_count: 0 },
];

export default function ManageStoryDesignPreview() {
  if (process.env.NODE_ENV === "production") notFound();
  return <AppShell><main className="page-enter mx-auto max-w-6xl px-4 py-8 sm:py-12"><p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Writer studio · Story</p><h1 className="mt-2 font-[family-name:var(--font-playfair)] text-4xl font-semibold">{story.title}</h1><ChapterManager story={story} chapters={chapters} aiEnabled /><VoiceMemoryPanel storyId={story.id} authorNotes="Keep the orchard’s rules mysterious until Mara chooses to trust Ivo." worldNotes="The salt tide rises at moonset. A map changes when its maker forgets a name." characters={[{ name: "Mara", notes: "Cartographer; distrusts the tide" }, { name: "Ivo", notes: "Keeper of the lantern" }]} styleProfile={{ pov: "close third person", tense: "past", voice: "quietly lyrical", sentence_rhythm: "short turns mixed with flowing descriptive lines", dialogue_style: "understated", diction: "sensory and precise", pacing: "patient, with a sharp final beat", devices: ["recurring water imagery"], avoid: ["explaining the mystery too early"] }} /></main></AppShell>;
}
