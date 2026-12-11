import { describe, expect, it } from 'vitest';
import { COMPLETE_LANGUAGES, translationCoverage, translations } from './translations';
import { languageOptions } from './languages';

describe('translationCoverage', () => {
  it('reports a share for every language the picker offers', () => {
    for (const lang of languageOptions) {
      expect(translationCoverage[lang.code], lang.code).toBeTypeOf('number');
    }
  });

  it('treats English as complete', () => {
    expect(translationCoverage.en).toBe(100);
  });

  it('never reports more than complete', () => {
    for (const [code, share] of Object.entries(translationCoverage)) {
      expect(share, code).toBeLessThanOrEqual(100);
      expect(share, code).toBeGreaterThan(0);
    }
  });

  it('reports Hindi as the most translated of the other languages', () => {
    const others = Object.entries(translationCoverage).filter(([code]) => code !== 'en');
    const best = others.sort((a, b) => b[1] - a[1])[0];
    expect(best[0]).toBe('hi');
  });

  it('only calls a language complete when the picker offers it as complete', () => {
    // The share is catalogue keys only, so 100 here would not mean the screens
    // render no English: strings still hardcoded in a component never enter the
    // catalogue. The picker is the one place that decides completeness, from a
    // hand-set list, so the share must not contradict it.
    const others = Object.entries(translationCoverage).filter(([code]) => code !== 'en');
    for (const [code, share] of others) {
      if (share === 100) {
        expect(COMPLETE_LANGUAGES, code).toContain(code);
      }
    }
  });

  it('keeps every language usable even where the share is low', () => {
    // full() fills the gaps from English, so no key is ever missing.
    const englishKeys = Object.keys(translations.en).length;
    for (const lang of languageOptions) {
      expect(Object.keys(translations[lang.code]).length, lang.code).toBe(englishKeys);
    }
  });
});

describe("language coverage helpers", () => {
  it("lists only the languages the picker offers, with English", async () => {
    const { completeLanguageNames, languageCoverage } = await import("./translations");
    const names = completeLanguageNames();
    expect(names.length).toBeGreaterThan(1);
    expect(names[0]).toMatch(/English/i);
    const cov = languageCoverage();
    expect(cov.offeredCount).toBe(names.length);
    expect(cov.total).toBeGreaterThanOrEqual(cov.offeredCount);
    expect(cov.inProgress).toBe(cov.total - cov.offeredCount);
  });
});
