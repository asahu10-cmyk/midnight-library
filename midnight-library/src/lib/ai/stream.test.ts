import { describe, expect, it } from "vitest";
import { streamTextDeltas } from "./stream";

async function* sampleStream(abort: AbortController) {
  yield { type: "content_block_delta", delta: { type: "text_delta", text: "first" } };
  abort.abort();
  yield { type: "content_block_delta", delta: { type: "text_delta", text: "ignored" } };
}

describe("Muse streaming", () => {
  it("stops forwarding text as soon as the request is aborted", async () => {
    const abort = new AbortController();
    const text: string[] = [];
    for await (const part of streamTextDeltas(sampleStream(abort), abort.signal)) text.push(part);
    expect(text).toEqual(["first"]);
  });
});
