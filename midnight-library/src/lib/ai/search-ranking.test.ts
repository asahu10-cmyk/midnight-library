import { describe, expect, it } from "vitest";
import { reciprocalRankFusion } from "./search-ranking";

describe("reciprocal rank fusion", () => {
  it("boosts stories appearing in both lexical and semantic rankings", () => {
    expect(reciprocalRankFusion([
      ["lexical-only", "shared", "other"],
      ["shared", "semantic-only"],
    ])).toEqual(["shared", "lexical-only", "semantic-only", "other"]);
  });

  it("applies the requested result limit", () => {
    expect(reciprocalRankFusion([["a", "b", "c"]], 2)).toEqual(["a", "b"]);
  });
});
