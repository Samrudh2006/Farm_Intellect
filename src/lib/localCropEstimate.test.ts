import { describe, it, expect } from "vitest";
import { estimateYield, estimatePrice } from "./localCropEstimate";

describe("local estimates", () => {
  it("computes wheat for a district and prints the basis", () => {
    const est = estimateYield({ crop: "Wheat", state: "Punjab", hectares: 2 });
    console.log("wheat/punjab:", JSON.stringify(est));
    expect(est).not.toBeNull();
    expect(est!.perHectareKg).toBeGreaterThan(0);
  });

  it("falls back to the national figure and says so", () => {
    const est = estimateYield({ crop: "Rice", state: "Atlantis", hectares: 1 });
    console.log("rice/atlantis:", JSON.stringify(est));
    expect(est!.basisKind).toBe("national");
  });

  it("returns nothing for a crop it does not hold", () => {
    console.log("dragonfruit:", JSON.stringify(estimateYield({ crop: "Dragonfruit", hectares: 1 })));
    expect(estimateYield({ crop: "Dragonfruit", hectares: 1 })).toBeNull();
  });

  it("computes a price range from mandi data", () => {
    const price = estimatePrice("Wheat");
    console.log("wheat price:", JSON.stringify(price));
    expect(price).not.toBeNull();
    expect(price!.modalMedian).toBeGreaterThan(0);
  });
});
