import { describe, expect, it } from "vitest";
import { selectVoiceSampleChapters } from "./context-samples";

describe("Muse voice samples", () => {
  it("excludes AI-assisted and short chapters, keeping the three most recent eligible chapters", () => {
    const chapters = [
      { id: "a", word_count: 600, ai_assisted: false },
      { id: "b", word_count: 900, ai_assisted: true },
      { id: "c", word_count: 400, ai_assisted: false },
      { id: "d", word_count: 700, ai_assisted: false },
      { id: "e", word_count: 800, ai_assisted: false },
      { id: "f", word_count: 900, ai_assisted: false },
    ];
    expect(selectVoiceSampleChapters(chapters).map(({ id }) => id)).toEqual(["d", "e", "f"]);
  });
});
