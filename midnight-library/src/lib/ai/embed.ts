import "server-only";

import { AiUnavailableError, aiConfig } from "@/lib/ai/config";
import { getSupabaseUrl } from "@/lib/supabase/url";

const BATCH_SIZE = 8;
const MAX_ATTEMPTS = 3;

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (!texts.length) return [];
  if (texts.length > BATCH_SIZE) {
    throw new RangeError(`Embedding batches may contain at most ${BATCH_SIZE} inputs.`);
  }
  if (aiConfig.embeddingsProvider !== "supabase") {
    throw new AiUnavailableError(`Unsupported embeddings provider: ${aiConfig.embeddingsProvider}`);
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = getSupabaseUrl();
  if (!serviceKey || !supabaseUrl) {
    throw new AiUnavailableError("The embedding service is not configured.");
  }

  let lastError: Error | undefined;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(`${supabaseUrl}/functions/v1/embed`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inputs: texts }),
        signal: AbortSignal.timeout(20_000),
        cache: "no-store",
      });
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(`Embedding request failed (${response.status}): ${detail.slice(0, 200)}`);
      }

      const payload: unknown = await response.json();
      if (
        !payload ||
        typeof payload !== "object" ||
        !("embeddings" in payload) ||
        !Array.isArray(payload.embeddings) ||
        payload.embeddings.length !== texts.length
      ) {
        throw new Error("The embedding service returned an invalid response.");
      }

      const embeddings = payload.embeddings.map((embedding: unknown) => {
        if (
          !Array.isArray(embedding) ||
          embedding.length !== 384 ||
          embedding.some((value) => typeof value !== "number" || !Number.isFinite(value))
        ) {
          throw new Error("The embedding service returned an invalid vector.");
        }
        return embedding as number[];
      });
      return embeddings;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("The embedding service failed.");
      if (attempt < MAX_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 250));
      }
    }
  }

  throw new AiUnavailableError(lastError?.message ?? "The embedding service is unavailable.");
}
