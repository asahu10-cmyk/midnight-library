import { describe, expect, it } from "vitest";
import { dailyGoalSchema } from "./stats";

describe("daily goal validator", () => {
  it("accepts goals inside the supported range", () => {
    expect(dailyGoalSchema.safeParse({ dailyGoalWords: "1200" }).success).toBe(
      true,
    );
  });

  it("rejects goals outside the database constraint", () => {
    expect(dailyGoalSchema.safeParse({ dailyGoalWords: "99" }).success).toBe(
      false,
    );
    expect(dailyGoalSchema.safeParse({ dailyGoalWords: "20001" }).success).toBe(
      false,
    );
  });
});
