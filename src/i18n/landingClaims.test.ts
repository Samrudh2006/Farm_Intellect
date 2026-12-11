import { describe, expect, it } from "vitest";
import { translations } from "./translations";

/**
 * The homepage once carried figures the app could not produce (10,000+ farmers,
 * 35% yield increase, 98% detection rate) and cards claiming live sensors,
 * real-time weather and offline diagnosis. These guards keep that copy from
 * coming back, in English or in any translation.
 */
const localeFiles = import.meta.glob<Record<string, string>>("/src/locales/*/translation.json", {
  eager: true,
  import: "default",
});

const CLAIM_KEYS = /^(landing\.|hero\.|features\.|phase1\.|page\.)/;

const BANNED: Array<{ label: string; pattern: RegExp }> = [
  { label: "35% yield claim", pattern: /35\s*%/ },
  { label: "98% detection claim", pattern: /98\s*%/ },
  { label: "10,000 farmers", pattern: /10[,\s]?000/ },
  { label: "100K farmers", pattern: /100\s*K/i },
  { label: "thousands of farmers", pattern: /thousands/i },
  { label: "active farmers count", pattern: /active farmers/i },
  { label: "real-time monitoring", pattern: /real[\s-]?time/i },
  { label: "machine learning claim", pattern: /machine learning/i },
  { label: "IoT sensor claim", pattern: /\bIoT\b/ },
  { label: "15-day forecast", pattern: /15[\s-]day/i },
  { label: "premium market access", pattern: /premium market/i },
  { label: "free trial", pattern: /free trial/i },
  // The app claimed "22 farmer languages" while three were complete. Any count
  // of languages now has to come from completeLanguageNames().
  { label: "language count claim", pattern: /\b2[0-9]\s*(farmer\s*)?languages?\b/i },
];

const claimEntries = (map: Record<string, string>) =>
  Object.entries(map).filter(([key]) => CLAIM_KEYS.test(key));

const locales: Array<[string, Record<string, string>]> = Object.entries(localeFiles).map(
  ([path, map]) => [path.split("/").slice(-2, -1)[0], map],
);

describe("homepage copy", () => {
  it("loads every locale file", () => {
    expect(locales.length).toBeGreaterThan(20);
  });

  it("carries no figure the app cannot produce, in any locale", () => {
    const offenders: string[] = [];
    for (const [code, map] of locales) {
      for (const [key, value] of claimEntries(map)) {
        for (const claim of BANNED) {
          if (claim.pattern.test(value)) offenders.push(`${code} ${key}: ${claim.label}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("carries no such claim in the compiled English bundle either", () => {
    const offenders: string[] = [];
    for (const [key, value] of claimEntries(translations.en)) {
      for (const claim of BANNED) {
        if (claim.pattern.test(value)) offenders.push(`${key}: ${claim.label}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("keeps the honest replacements in place", () => {
    expect(translations.en["landing.stats.crops"]).toBe("Crops in the crop guide");
    expect(translations.en["landing.stats.mandi"]).toBe("Mandi price records");
    expect(translations.en["landing.stats.diseases"]).toBe("Disease entries");
    expect(translations.en["landing.stats.active_farmers"]).toBeUndefined();
    expect(translations.en["landing.feature.weather.description"]).toMatch(/5-day forecast/);
    expect(translations.en["landing.feature.irrigation.details"]).toMatch(/does not read soil moisture sensors/);
    expect(translations.en["landing.feature.scanner.details"]).toMatch(/no offline mode/);
  });
});
