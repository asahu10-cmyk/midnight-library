export type AiFeature = "write" | "rewrite" | "brainstorm" | "ask" | "summary" | "embed";

export function quotaLimitFor(
  feature: AiFeature,
  limits: { writer: number; ask: number },
) {
  return feature === "ask" ? limits.ask : limits.writer;
}

export function quotaFeaturesFor(feature: AiFeature): AiFeature[] {
  return feature === "ask"
    ? ["ask"]
    : ["write", "rewrite", "brainstorm", "summary", "embed"];
}
