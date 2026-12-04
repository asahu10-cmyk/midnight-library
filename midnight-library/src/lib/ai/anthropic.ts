import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { aiConfig, AiUnavailableError } from "@/lib/ai/config";

let client: Anthropic | undefined;

export function getAnthropicClient() {
  if (!aiConfig.enabled || !aiConfig.apiKey) throw new AiUnavailableError();
  client ??= new Anthropic({ apiKey: aiConfig.apiKey });
  return client;
}
