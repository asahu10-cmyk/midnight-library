import { describe, expect, it } from "vitest";
import {
  readerProgressSchema,
  readerSettingsSchema,
  recordReadingSchema,
} from "./reader";

describe("reader validators", () => {
  it("bounds saved progress and reader preferences", () => {
    const uuid = "11111111-1111-4111-8111-111111111111";
    expect(
      readerProgressSchema.safeParse({
        storyId: uuid,
        chapterId: uuid,
        scrollPct: 0.4,
      }).success,
    ).toBe(true);
    expect(
      readerProgressSchema.safeParse({
        storyId: uuid,
        chapterId: uuid,
        scrollPct: 2,
      }).success,
    ).toBe(false);
    expect(
      readerSettingsSchema.safeParse({
        theme: "sepia",
        fontFamily: "literata",
        fontSize: 28,
        lineHeight: 1.8,
        paragraphSpacing: 1.4,
        textWidth: 680,
      }).success,
    ).toBe(true);
    expect(
      readerSettingsSchema.safeParse({
        theme: "dark",
        fontFamily: "inter",
        fontSize: 40,
        lineHeight: 1.8,
        paragraphSpacing: 1.4,
        textWidth: 680,
      }).success,
    ).toBe(false);
  });

  it("caps reading metrics before calling the habit RPC", () => {
    expect(
      recordReadingSchema.safeParse({ words: 3000, seconds: 1800 }).success,
    ).toBe(true);
    expect(
      recordReadingSchema.safeParse({ words: 3001, seconds: 10 }).success,
    ).toBe(false);
  });
});
