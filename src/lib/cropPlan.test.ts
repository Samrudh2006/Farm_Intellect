import { describe, expect, it } from 'vitest';
import { daysToHarvest, formatArea, formatStoredDate } from './cropPlan';

describe('daysToHarvest', () => {
  const today = new Date(2026, 11, 11); // 11 Dec 2026

  it('counts whole days to a future harvest', () => {
    expect(daysToHarvest('2027-01-10', today)).toBe(30);
  });

  it('returns null for a harvest that has passed', () => {
    expect(daysToHarvest('2026-06-20', today)).toBeNull();
  });

  it('returns null when there is no date', () => {
    expect(daysToHarvest(null, today)).toBeNull();
    expect(daysToHarvest(undefined, today)).toBeNull();
  });

  it('returns null for an unparseable date instead of NaN', () => {
    expect(daysToHarvest('not-a-date', today)).toBeNull();
  });
});

describe('formatArea', () => {
  it('formats a whole number of acres', () => {
    expect(formatArea(12)).toBe('12 acres');
    expect(formatArea('12.50')).toBe('12.5 acres');
  });

  it('says so when the area is missing or nonsense', () => {
    expect(formatArea(null)).toBe('Area not set');
    expect(formatArea(0)).toBe('Area not set');
    expect(formatArea('abc')).toBe('Area not set');
  });
});

describe('formatStoredDate', () => {
  it('formats a stored date', () => {
    expect(formatStoredDate('2026-12-11')).toBe('11 Dec 2026');
  });

  it('returns null for missing or bad dates', () => {
    expect(formatStoredDate(null)).toBeNull();
    expect(formatStoredDate('')).toBeNull();
    expect(formatStoredDate('x')).toBeNull();
  });
});
