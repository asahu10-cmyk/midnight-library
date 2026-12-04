import "server-only";

import { htmlToText } from "@/lib/ai/chunk";
import { fitWordBudget } from "@/lib/ai/context-budget";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertAiUser } from "@/lib/ai/usage";

export { fitWordBudget } from "@/lib/ai/context-budget";

export type WriterContextInput = {
  storyId: string;
  userId: string;
  brief: string;
  previousText?: string;
  styleSample?: string;
  useStoryMemory?: boolean;
};

export type WriterContext = {
  storyId: string;
  story: {
    title: string;
    blurb: string;
    tags: string[];
    maturity: string;
    genres: string[];
  };
  styleProfile: Record<string, unknown> | null;
  voiceSamples: string[];
  storyMemory: string;
  relevantPassages: { chapterNumber: number; content: string }[];
  previousText: string;
  coldStart: boolean;
};

export async function buildWriterContext(input: WriterContextInput): Promise<WriterContext> {
  await assertAiUser(input.userId);
  const admin = createAdminClient();
  const { data: story, error: storyError } = await admin
    .from("stories")
    .select("id,author_id,title,blurb,tags,maturity")
    .eq("id", input.storyId)
    .maybeSingle();
  if (storyError) throw new Error("Story context could not be loaded.");
  if (!story || story.author_id !== input.userId) {
    throw new Error("You can only ask Muse about your own story.");
  }

  const [
    { data: genreLinks, error: genreError },
    { data: chapters, error: chapterError },
    { data: bible, error: bibleError },
  ] = await Promise.all([
    admin.from("story_genres").select("genres(name)").eq("story_id", story.id),
    admin.from("chapters")
      .select("id,number,title,content_html,word_count,ai_assisted,status")
      .eq("story_id", story.id)
      .order("number", { ascending: true })
      .limit(500),
    admin.from("story_bible")
      .select("style_profile,voice_samples,characters,world_notes,author_notes")
      .eq("story_id", story.id)
      .maybeSingle(),
  ]);
  if (genreError || chapterError || bibleError) {
    throw new Error("Story context could not be assembled.");
  }

  const genres = (genreLinks ?? []).flatMap((link) => {
    const relation = link.genres as unknown as { name: string } | null;
    return relation ? [relation.name] : [];
  });
  const safeChapters = chapters ?? [];
  const coldStart = safeChapters.length === 0;
  const authorSamples = safeChapters
    .filter((chapter) => !chapter.ai_assisted && chapter.word_count >= 500)
    .slice(-3)
    .map((chapter) => {
      const sample = htmlToText(chapter.content_html).split(/\s+/).slice(0, 900).join(" ");
      return `<voice_sample chapter="${chapter.number}">\n${sample}\n</voice_sample>`;
    });
  if (input.styleSample?.trim()) {
    authorSamples.unshift(`<pasted_style_sample>\n${input.styleSample.trim().slice(0, 6000)}\n</pasted_style_sample>`);
  }

  const chapterIds = safeChapters.map((chapter) => chapter.id);
  const { data: summaries, error: summaryError } = chapterIds.length
    ? await admin.from("chapter_summaries")
      .select("chapter_id,summary")
      .eq("story_id", story.id)
    : { data: [], error: null };
  if (summaryError) throw new Error("Story summaries could not be loaded.");
  const summaryByChapter = new Map((summaries ?? []).map((row) => [row.chapter_id, row.summary]));
  const orderedMemory = input.useStoryMemory === false
    ? []
    : safeChapters.flatMap((chapter) => {
        const summary = summaryByChapter.get(chapter.id);
        return summary ? [`[Chapter ${chapter.number}] ${summary}`] : [];
      });
  const memoryBudget = fitWordBudget(
    [
      bible?.characters ? `Characters: ${JSON.stringify(bible.characters)}` : "",
      bible?.world_notes ? `World notes: ${bible.world_notes}` : "",
      bible?.author_notes ? `Author notes: ${bible.author_notes}` : "",
      ...orderedMemory,
    ],
    2200,
  ).join("\n");
  const publishedChapters = safeChapters.filter((chapter) => chapter.status === "published");
  const maxChapter = publishedChapters.at(-1)?.number ?? 0;
  let relevantPassages: WriterContext["relevantPassages"] = [];
  if (input.brief.trim() && maxChapter > 0) {
    const { embedTexts } = await import("@/lib/ai/embed");
    const [embedding] = await embedTexts([input.brief.slice(0, 4000)]);
    const { data: passages, error: passageError } = await admin.rpc("match_story_chunks", {
      p_story: story.id,
      p_embedding: `[${embedding.join(",")}]`,
      p_max_chapter: maxChapter,
      p_k: 3,
    });
    if (passageError) throw new Error("Relevant published passages could not be loaded.");
    const rows: unknown[] = Array.isArray(passages) ? passages : [];
    relevantPassages = rows.flatMap((row) => {
      if (!row || typeof row !== "object") return [];
      const chapterNumber = "chapter_number" in row ? row.chapter_number : null;
      const content = "content" in row ? row.content : null;
      return typeof chapterNumber === "number" && typeof content === "string"
        ? [{ chapterNumber, content }]
        : [];
    });
  }

  return {
    storyId: story.id,
    story: {
      title: story.title,
      blurb: story.blurb ?? "",
      tags: story.tags ?? [],
      maturity: story.maturity,
      genres,
    },
    styleProfile: bible?.style_profile as Record<string, unknown> | null,
    voiceSamples: authorSamples,
    storyMemory: memoryBudget,
    relevantPassages,
    previousText: input.previousText?.trim().split(/\s+/).slice(-600).join(" ") ?? "",
    coldStart,
  };
}

export function renderWriterContext(context: WriterContext) {
  const { story } = context;
  return [
    `<story>\nTitle: ${story.title}\nGenres: ${story.genres.join(", ")}\nTags: ${story.tags.join(", ")}\nMaturity: ${story.maturity}\nBlurb: ${story.blurb}\n</story>`,
    context.styleProfile ? `<style_profile>\n${JSON.stringify(context.styleProfile)}\n</style_profile>` : "",
    context.voiceSamples.length ? `<voice_samples>\n${context.voiceSamples.join("\n")}\n</voice_samples>` : "",
    context.storyMemory ? `<story_memory>\n${context.storyMemory}\n</story_memory>` : "",
    context.relevantPassages.length
      ? `<relevant_passages>\n${context.relevantPassages.map((passage) => `[Chapter ${passage.chapterNumber}] ${passage.content}`).join("\n")}\n</relevant_passages>`
      : "",
    context.previousText ? `<previous_text>\n${context.previousText}\n</previous_text>` : "",
  ].filter(Boolean).join("\n\n");
}
