import "server-only";

const apiKey = process.env.ANTHROPIC_API_KEY?.trim();

export const aiConfig = {
  enabled: process.env.AI_ENABLED === "true" && Boolean(apiKey),
  hasApiKey: Boolean(apiKey),
  apiKey,
  writerModel: process.env.AI_WRITER_MODEL ?? "claude-sonnet-5-5",
  utilityModel: process.env.AI_UTILITY_MODEL ?? "claude-haiku-5-5",
  dailyLimitWriter: positiveInteger(process.env.AI_DAILY_LIMIT_WRITER, 15),
  dailyLimitAsk: positiveInteger(process.env.AI_DAILY_LIMIT_ASK, 30),
  embeddingsProvider: process.env.EMBEDDINGS_PROVIDER ?? "supabase",
} as const;

function positiveInteger(value: string | undefined, fallback: number) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export class AiUnavailableError extends Error {
  constructor(message = "AI features are unavailable right now.") {
    super(message);
    this.name = "AiUnavailableError";
  }
}

export function requireAiEnabled() {
  if (!aiConfig.enabled) throw new AiUnavailableError();
}
