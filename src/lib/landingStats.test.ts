import { describe, expect, it } from "vitest";
import { cropsData } from "@/data/cropsData";
import { mandiPrices } from "@/data/mandiPrices";
import { cropDiseases } from "@/data/cropDiseases";
import { describeDataset, getLandingStats, recordedOn } from "./landingStats";

describe("landing stats", () => {
  it("counts only what the app stores, never a marketing figure", () => {
    const stats = getLandingStats();
    const byId = Object.fromEntries(stats.map((s) => [s.id, s]));

    expect(byId.crops.value).toBe(cropsData.length);
    expect(byId.mandi.value).toBe(mandiPrices.length);
    expect(byId.diseases.value).toBe(cropDiseases.length);
    expect(stats).toHaveLength(3);
  });

  it("names the source and the recording date of every count", () => {
    for (const stat of getLandingStats()) {
      expect(stat.note, stat.id).toMatch(/recorded \d{1,2} [A-Z][a-z]{2} \d{4}$/);
      expect(stat.note.length, stat.id).toBeGreaterThan(20);
    }
  });

  it("formats a metadata date in UTC so the label cannot drift by timezone", () => {
    expect(recordedOn("2024-10-15T00:00:00Z")).toBe("15 Oct 2024");
    expect(recordedOn("2024-12-01T23:30:00Z")).toBe("1 Dec 2024");
    expect(recordedOn("not a date")).toBeNull();
  });

  it("falls back to the bare source when the date is unreadable", () => {
    expect(describeDataset({ version: "1", lastUpdated: "oops", source: "Some source" })).toBe("Some source");
  });
});
