import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { fitWordBudget } from "./context-budget";

describe("AI context budgeting", () => {
  it("keeps context within the word cap and preserves source priority", () => {
    const result = fitWordBudget(["story title genre", "author memory summary"], 5);
    expect(result).toEqual(["story title genre", "author memory"]);
    expect(result.join(" ").split(/\s+/)).toHaveLength(5);
  });

  it("handles empty and zero-budget contexts", () => {
    expect(fitWordBudget(["", "memory"], 0)).toEqual([]);
    expect(fitWordBudget(["  ", "memory"], 1)).toEqual(["memory"]);
  });
});
