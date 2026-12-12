import { describe, it, expect } from "vitest";
import { apiBaseUrl, apiUrl } from "./api";

describe("apiUrl", () => {
  it("carries the /api root on the base exactly once", () => {
    expect(apiBaseUrl.endsWith("/api")).toBe(true);
    expect(apiUrl("/api")).toBe(apiBaseUrl);
  });

  it("accepts a path with or without the /api prefix", () => {
    expect(apiUrl("/api/farm/fields")).toBe(`${apiBaseUrl}/farm/fields`);
    expect(apiUrl("/farm/fields")).toBe(`${apiBaseUrl}/farm/fields`);
  });

  it("never produces a doubled prefix", () => {
    expect(apiUrl("/api/documents/my-documents")).not.toContain("/api/api/");
    expect(apiUrl("/documents/my-documents")).not.toContain("/api/api/");
  });
});
