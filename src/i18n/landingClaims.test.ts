import { describe, expect, it } from "vitest";
import { COMPLETE_LANGUAGES } from "./translations";

/**
 * The homepage once carried figures the app could not produce (10,000+ farmers,
 * 35% yield increase, 98% detection rate) and cards claiming live sensors,
 * real-time weather and offline diagnosis. These guards keep that copy from
 * coming back.
 *
 * The first version of this test only scanned the landing, hero and features
 * key families, which let the same claims sit untouched in ai., weather.,
 * sensors. and phase1. It now scans every key. Two scopes, on purpose:
 *
 * - numeric claims are checked in every locale, because a number is a number in
 *   any language;
 * - wording claims are checked in the locales the picker actually offers
 *   (English plus COMPLETE_LANGUAGES), because those are the only ones a user
 *   can see. A half-translated locale that keeps an English claim is a gap to
 *   fix, not something the product shows.
 */
const localeFiles = import.meta.glob<Record<string, string>>("/src/locales/*/translation.json", {
  eager: true,
  import: "default",
});

type Rule = { label: string; pattern: RegExp };

const NUMBER_CLAIMS: Rule[] = [
  { label: "35% yield claim", pattern: /35\s*%/ },
  { label: "98% detection claim", pattern: /98\s*%/ },
  { label: "10,000 farmers", pattern: /10[,\s]?000/ },
  { label: "100K farmers", pattern: /100\s*K/i },
  { label: "thousands of farmers", pattern: /thousands/i },
  { label: "active farmers count", pattern: /active farmers/i },
  { label: "language count claim", pattern: /\b2[0-9]\s*(farmer\s*)?languages?\b/i },
];

const WORDING_CLAIMS: Rule[] = [
  { label: "machine learning claim", pattern: /machine learning/i },
  { label: "IoT sensor claim", pattern: /\bIoT\b/ },
  { label: "15-day forecast", pattern: /15[\s-]day/i },
  { label: "premium market access", pattern: /premium market/i },
  { label: "free trial", pattern: /free trial/i },
  { label: "real-time claim", pattern: /real[\s-]?time/i },
];

/**
 * Keys where a claim above is true and checked, with the reason. Anything not
 * listed here has to change its wording instead of being added to this list.
 */
const ALLOWED: Record<string, string> = {
  "weather.subtitle":
    "Checked live on 12 Dec: the page calls geocoding-api.open-meteo.com and api.open-meteo.com on load, two requests, and renders the returned temperature (14C that run).",
  "ai.realtime_advice":
    "Checked live on 12 Dec: a new question grew the page from 764 to 4386 characters with an answer generated for that question.",
  "ai.voice_agent_subtitle":
    "Checked live on 12 Dec: Read this reply aloud calls window.speechSynthesis.speak once per click, so the voice output is real rather than described.",
};

const locales: Array<[string, Record<string, string>]> = Object.entries(localeFiles).map(
  ([path, map]) => [path.split("/").slice(-2, -1)[0], map],
);

const offered = new Set<string>(["en", ...COMPLETE_LANGUAGES]);
const scan = (map: Record<string, string>, rules: Rule[], checkKey: (key: string) => boolean) =>
  Object.entries(map)
    .filter(([key]) => checkKey(key) && !(key in ALLOWED))
    .flatMap(([key, value]) =>
      typeof value === "string"
        ? rules.filter((rule) => rule.pattern.test(value)).map((rule) => `${key}: ${rule.label}`)
        : [],
    );

describe("claims in interface copy", () => {
  it("loads every locale file", () => {
    expect(locales.length).toBeGreaterThan(10);
  });

  it("carries no figure the app cannot produce, in any locale", () => {
    const offenders = locales.flatMap(([name, map]) =>
      scan(map, NUMBER_CLAIMS, () => true).map((hit) => `${name} ${hit}`),
    );
    expect(offenders).toEqual([]);
  });

  it("carries no wording claim in a locale the picker offers, except where it is checked", () => {
    const offenders = locales
      .filter(([name]) => offered.has(name))
      .flatMap(([name, map]) => scan(map, WORDING_CLAIMS, () => true).map((hit) => `${name} ${hit}`));
    expect(offenders).toEqual([]);
  });

  it("keeps every allowlisted key present, so the reasons do not rot", () => {
    const en = locales.find(([name]) => name === "en")?.[1] ?? {};
    for (const key of Object.keys(ALLOWED)) {
      expect(en[key], `${key} is allowlisted but missing`).toBeTruthy();
    }
  });
});
