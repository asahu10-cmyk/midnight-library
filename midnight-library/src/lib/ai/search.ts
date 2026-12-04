import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { embedTexts } from "@/lib/ai/embed";

const EMBEDDING_CACHE_TTL_MS = 5 * 60 * 1000;
const EMBEDDING_CACHE_LIMIT = 128;
const embeddingCache = new Map<string, { vector: number[]; expiresAt: number }>();

function storyIdsFrom(data: unknown) {
  const rows: unknown[] = Array.isArray(data) ? data : [];
  return rows.flatMap((row) => {
    if (!row || typeof row !== "object" || !("story_id" in row)) return [];
    return typeof row.story_id === "string" ? [row.story_id] : [];
  });
}

async function queryEmbedding(query: string) {
  const key = query.trim().toLocaleLowerCase().replace(/\s+/g, " ");
  const now = Date.now();
  const cached = embeddingCache.get(key);
  if (cached && cached.expiresAt > now) {
    embeddingCache.delete(key);
    embeddingCache.set(key, cached);
    return cached.vector;
  }
  if (cached) embeddingCache.delete(key);

  const [vector] = await embedTexts([key]);
  if (!vector) throw new Error("The search embedding could not be generated.");
  embeddingCache.set(key, { vector, expiresAt: now + EMBEDDING_CACHE_TTL_MS });
  while (embeddingCache.size > EMBEDDING_CACHE_LIMIT) {
    const oldest = embeddingCache.keys().next().value;
    if (oldest === undefined) break;
    embeddingCache.delete(oldest);
  }
  return vector;
}

export async function semanticStoryIds(query: string, allowMature: boolean): Promise<string[]> {
  const vector = await queryEmbedding(query);
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("search_stories_semantic", {
    p_embedding: `[${vector.join(",")}]`,
    p_allow_mature: allowMature,
    p_k: 36,
  });
  if (error) throw new Error("Meaning-based story search is unavailable.");
  return storyIdsFrom(data);
}

export async function similarStoryIds(storyId: string, allowMature: boolean): Promise<string[]> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("similar_stories", {
    p_story: storyId,
    p_allow_mature: allowMature,
    p_k: 12,
  });
  if (error) throw new Error("Similar stories could not be loaded.");
  return storyIdsFrom(data);
}
