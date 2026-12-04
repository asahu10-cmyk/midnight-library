import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { quotaFeaturesFor, quotaLimitFor, quotaReached } from "./quota-policy";

describe("AI daily quota policy", () => {
  it("groups all writing assistance under the writer allowance", () => {
    expect(quotaFeaturesFor("write")).toEqual(["write", "rewrite", "brainstorm", "summary", "embed"]);
    expect(quotaFeaturesFor("summary")).toEqual(["write", "rewrite", "brainstorm", "summary", "embed"]);
    expect(quotaLimitFor("write", { writer: 15, ask: 30 })).toBe(15);
  });

  it("keeps Ask the Archive on its own allowance", () => {
    expect(quotaFeaturesFor("ask")).toEqual(["ask"]);
    expect(quotaLimitFor("ask", { writer: 15, ask: 30 })).toBe(30);
  });

  it("blocks requests at the daily limit but permits those below it", () => {
    expect(quotaReached(29, 30)).toBe(false);
    expect(quotaReached(30, 30)).toBe(true);
    expect(quotaReached(null, 30)).toBe(false);
  });
});
