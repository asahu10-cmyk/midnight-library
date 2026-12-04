export async function* streamTextDeltas(
  events: AsyncIterable<unknown>,
  signal: AbortSignal,
) {
  for await (const event of events) {
    if (signal.aborted) return;
    if (!event || typeof event !== "object" || !("type" in event) || event.type !== "content_block_delta") continue;
    const delta = "delta" in event ? event.delta : null;
    if (!delta || typeof delta !== "object" || !("type" in delta) || delta.type !== "text_delta") continue;
    if ("text" in delta && typeof delta.text === "string") yield delta.text;
  }
}
