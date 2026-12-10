import { describe, expect, it } from 'vitest';
import { translationCoverage, translations } from './translations';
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
    expect(best[1]).toBeLessThan(100);
  });

  it('keeps every language usable even where the share is low', () => {
    // full() fills the gaps from English, so no key is ever missing.
    const englishKeys = Object.keys(translations.en).length;
    for (const lang of languageOptions) {
      expect(Object.keys(translations[lang.code]).length, lang.code).toBe(englishKeys);
    }
  });
});
