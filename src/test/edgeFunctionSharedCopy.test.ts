import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// The Supabase dashboard editor stores a function's files flat, so
// analyze-feedback cannot import ../_shared/ai.ts there: the bundle fails with
// "Module not found". It keeps its own copy instead, and this test is what
// catches the copy drifting away from the shared original.
const HEADER = "// Copied from supabase/functions/_shared/ai.ts.";

describe("analyze-feedback keeps an exact copy of the shared AI helper", () => {
  it("differs from _shared/ai.ts only by the explanatory header", () => {
    const root = process.cwd();
    const shared = readFileSync(resolve(root, "supabase/functions/_shared/ai.ts"), "utf8");
    const copy = readFileSync(resolve(root, "supabase/functions/analyze-feedback/ai.ts"), "utf8");

    expect(copy.startsWith(HEADER)).toBe(true);

    const body = copy.slice(copy.indexOf("\n", copy.indexOf("they drift apart.")) + 1);
    expect(body).toBe(shared);
  });
});
