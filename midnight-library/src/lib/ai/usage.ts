import "server-only";

import { aiConfig } from "@/lib/ai/config";
import { quotaFeaturesFor, quotaLimitFor, quotaReached, type AiFeature } from "@/lib/ai/quota-policy";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type { AiFeature } from "@/lib/ai/quota-policy";

export class AiQuotaExceededError extends Error {
  constructor(public readonly feature: AiFeature) {
    super("You've reached today's AI assistance limit. Please try again tomorrow.");
    this.name = "AiQuotaExceededError";
  }
}

export async function assertAiUser(userId: string) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || user.id !== userId) {
    throw new Error("Sign in to use AI features.");
  }
}

export async function assertQuota(userId: string, feature: AiFeature) {
  await assertAiUser(userId);
  const limit = quotaLimitFor(feature, {
    writer: aiConfig.dailyLimitWriter,
    ask: aiConfig.dailyLimitAsk,
  });
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const admin = createAdminClient();
  let query = admin
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", startOfDay.toISOString());
  query = query.in("feature", quotaFeaturesFor(feature));
  const { count, error } = await query;
  if (error) throw new Error("AI usage limits could not be checked.");
  if (quotaReached(count, limit)) throw new AiQuotaExceededError(feature);
}

export async function logAiUsage(input: {
  userId: string;
  feature: AiFeature;
  model: string;
  inputTokens: number;
  outputTokens: number;
}) {
  await assertAiUser(input.userId);
  const admin = createAdminClient();
  const { error } = await admin.from("ai_usage").insert({
    user_id: input.userId,
    feature: input.feature,
    model: input.model,
    input_tokens: Math.max(0, Math.floor(input.inputTokens)),
    output_tokens: Math.max(0, Math.floor(input.outputTokens)),
  });
  if (error) throw new Error("AI usage could not be recorded.");
}
