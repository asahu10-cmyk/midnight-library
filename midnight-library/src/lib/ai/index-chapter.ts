import "server-only";

import { createHash } from "node:crypto";
import { aiConfig } from "@/lib/ai/config";
import { chunkText, htmlToText } from "@/lib/ai/chunk";
import { embedTexts } from "@/lib/ai/embed";
import { summarizeChapterForOwner } from "@/lib/ai/memory";
import { assertAiUser, logAiUsage } from "@/lib/ai/usage";
import { createAdminClient } from "@/lib/supabase/admin";

export async function indexChapter(chapterId: string, userId: string) {
  await assertAiUser(userId);
  const admin = createAdminClient();
  const { data: chapter, error: chapterError } = await admin
    .from("chapters")
    .select("id,story_id,number,status,content_html,indexed_hash")
    .eq("id", chapterId)
    .maybeSingle();
  if (chapterError) throw new Error("Chapter indexing could not load the chapter.");
  if (!chapter) throw new Error("Chapter not found.");

  const { data: story, error: storyError } = await admin
    .from("stories")
    .select("id,author_id,title,blurb,tags,maturity,is_published,is_hidden")
    .eq("id", chapter.story_id)
    .maybeSingle();
  if (storyError) throw new Error("Chapter indexing could not load the story.");
  if (!story || story.author_id !== userId) throw new Error("You cannot index another writer's chapter.");

  if (chapter.status !== "published" || !story.is_published || story.is_hidden) {
    const { error } = await admin.from("story_chunks").delete().eq("chapter_id", chapter.id);
    if (error) throw new Error("Unpublished chapter chunks could not be removed.");
    if (chapter.indexed_hash) {
      const { error: hashError } = await admin
        .from("chapters")
        .update({ indexed_hash: null })
        .eq("id", chapter.id);
      if (hashError) throw new Error("Chapter indexing state could not be reset.");
    }
    return { indexed: false, unchanged: false, chunks: 0 };
  }

  const text = htmlToText(chapter.content_html);
  const contentHash = createHash("sha256").update(text).digest("hex");
  if (chapter.indexed_hash === contentHash) {
    return { indexed: true, unchanged: true, chunks: 0 };
  }

  const chunks = chunkText(text);
  const vectors: number[][] = [];
  let embeddingInputs = 0;
  for (let offset = 0; offset < chunks.length; offset += 8) {
    const batch = chunks.slice(offset, offset + 8);
    const embeddings = await embedTexts(batch);
    vectors.push(...embeddings);
    embeddingInputs += batch.length;
  }

  if (chunks.length) {
    const { error: insertError } = await admin.from("story_chunks").upsert(
      chunks.map((content, chunkIndex) => ({
        story_id: story.id,
        chapter_id: chapter.id,
        chapter_number: chapter.number,
        chunk_index: chunkIndex,
        content,
        embedding: `[${vectors[chunkIndex].join(",")}]`,
      })),
      { onConflict: "chapter_id,chunk_index" },
    );
    if (insertError) throw new Error("New chapter chunks could not be saved.");
  }
  const { error: staleChunksError } = await admin
    .from("story_chunks")
    .delete()
    .eq("chapter_id", chapter.id)
    .gte("chunk_index", chunks.length);
  if (staleChunksError) throw new Error("Stale chapter chunks could not be removed.");
  const { error: hashError } = await admin
    .from("chapters")
    .update({ indexed_hash: contentHash })
    .eq("id", chapter.id);
  if (hashError) throw new Error("Chapter indexing state could not be saved.");

  await refreshStoryEmbedding(story, userId, admin);

  if (embeddingInputs) {
    await logAiUsage({
      userId,
      feature: "embed",
      model: "gte-small",
      inputTokens: chunks.reduce((sum, chunk) => sum + Math.ceil(chunk.length / 4), 0),
      outputTokens: 0,
    });
  }
  if (aiConfig.enabled) {
    try {
      await summarizeChapterForOwner(chapter.id, userId);
    } catch (error) {
      console.error("Chapter summary generation failed:", error instanceof Error ? error.message : "unknown error");
    }
  }
  return { indexed: true, unchanged: false, chunks: chunks.length };
}

export async function refreshStoryEmbeddingForOwner(storyId: string, userId: string) {
  await assertAiUser(userId);
  const admin = createAdminClient();
  const { data: story, error } = await admin
    .from("stories")
    .select("id,author_id,title,blurb,tags,maturity,is_published,is_hidden")
    .eq("id", storyId)
    .maybeSingle();
  if (error) throw new Error("Story search data could not be loaded.");
  if (!story || story.author_id !== userId) throw new Error("You cannot index another writer's story.");
  if (!story.is_published || story.is_hidden) return false;
  await refreshStoryEmbedding(story, userId, admin);
  return true;
}

async function refreshStoryEmbedding(
  story: {
    id: string;
    title: string;
    blurb: string | null;
    tags: string[] | null;
  },
  userId: string,
  admin: ReturnType<typeof createAdminClient>,
) {
  const { data: genreLinks, error: genreError } = await admin
    .from("story_genres")
    .select("genres(name)")
    .eq("story_id", story.id);
  if (genreError) throw new Error("Story genres could not be loaded for indexing.");
  const genres = (genreLinks ?? []).flatMap((link) => {
    const relation = link.genres as unknown as { name: string } | null;
    return relation ? [relation.name] : [];
  });
  const storyText = [
    story.title,
    story.blurb ?? "",
    (story.tags ?? []).join(" "),
    genres.join(" "),
  ].filter(Boolean).join("\n");
  if (!storyText.trim()) return;
  const [storyVector] = await embedTexts([storyText.slice(0, 4000)]);
  if (!storyVector || storyVector.length !== 384) {
    throw new Error("The embedding service returned an invalid story vector.");
  }
  const { error: storyEmbedError } = await admin.from("story_embeddings").upsert({
    story_id: story.id,
    embedding: `[${storyVector.join(",")}]`,
    updated_at: new Date().toISOString(),
  }, { onConflict: "story_id" });
  if (storyEmbedError) throw new Error("Story search embedding could not be refreshed.");
  await logAiUsage({
    userId,
    feature: "embed",
    model: "gte-small",
    inputTokens: Math.ceil(storyText.length / 4),
    outputTokens: 0,
  });
}
