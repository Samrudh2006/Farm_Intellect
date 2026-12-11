import { describe, expect, it } from 'vitest';
import { buildFarmInsights, currentSeason } from './farmInsights';
import type { CropPlanRow } from './cropPlan';

const today = new Date(2026, 11, 11); // 11 Dec 2026, Rabi season

const paddy: CropPlanRow = {
  id: 'c1',
  crop_name: 'Paddy',
  season: 'Kharif',
  sowing_date: '2026-06-20',
  expected_harvest: '2026-11-01',
  area_acres: 2.5,
  status: 'growing',
  notes: null,
};

describe('currentSeason', () => {
  it('reads the season from the month', () => {
    expect(currentSeason(new Date(2026, 11, 11))).toBe('Rabi');
    expect(currentSeason(new Date(2026, 0, 5))).toBe('Rabi');
    expect(currentSeason(new Date(2026, 3, 20))).toBe('Zaid');
    expect(currentSeason(new Date(2026, 7, 1))).toBe('Kharif');
  });
});

describe('buildFarmInsights', () => {
  it('says nothing when nothing was recorded', () => {
    expect(buildFarmInsights([], today)).toEqual([]);
  });

  it('flags a harvest window that is close, from the stored date', () => {
    const insights = buildFarmInsights(
      [{ ...paddy, expected_harvest: '2026-12-18' }],
      today,
    );
    const harvest = insights.find((insight) => insight.id === 'harvest-soon-c1');
    expect(harvest).toMatchObject({ kind: 'alert', priority: 'high' });
    expect(harvest?.title).toContain('Paddy');
    expect(harvest?.title).toContain('7 days');
    expect(harvest?.description).toContain('18 Dec 2026');
  });

  it('asks for the record to be updated once the harvest date has passed', () => {
    const insights = buildFarmInsights([paddy], today);
    const passed = insights.find((insight) => insight.id === 'harvest-passed-c1');
    expect(passed).toMatchObject({ kind: 'recommendation', priority: 'medium' });
    expect(passed?.title).toContain('40 days past');
  });

  it('does not invent a harvest window when the date is far away', () => {
    const insights = buildFarmInsights([{ ...paddy, expected_harvest: '2027-03-01' }], today);
    expect(insights.some((insight) => insight.id.startsWith('harvest-'))).toBe(false);
  });

  it('points at a missing sowing date', () => {
    const insights = buildFarmInsights([{ ...paddy, sowing_date: null }], today);
    expect(insights.find((insight) => insight.id === 'no-sowing-c1')).toMatchObject({
      category: 'Crop record',
      priority: 'low',
    });
  });

  it('notes when no crop is recorded for the season it is now', () => {
    const insights = buildFarmInsights([paddy], today);
    expect(insights.find((insight) => insight.id === 'no-rabi-crop')?.title).toBe('No Rabi crop recorded');
  });

  it('stays quiet about the season when a matching crop exists', () => {
    const insights = buildFarmInsights([{ ...paddy, season: 'rabi' }], today);
    expect(insights.some((insight) => insight.id.startsWith('no-'))).toBe(false);
  });

  it('orders the urgent ones first and caps the list at five', () => {
    const crops: CropPlanRow[] = Array.from({ length: 8 }, (_, index) => ({
      ...paddy,
      id: `c${index}`,
      crop_name: `Crop ${index}`,
      expected_harvest: '2026-12-14',
      sowing_date: null,
    }));
    const insights = buildFarmInsights(crops, today);
    expect(insights).toHaveLength(5);
    expect(insights[0].priority).toBe('high');
  });
});
