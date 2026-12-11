import { beforeEach, describe, expect, it } from 'vitest';
import {
  getCropPlans,
  getExpertBookings,
  getFieldHistoryEntries,
  getGeoPreference,
  getPolls,
} from './phase1-storage';

describe('phase-1 storage getters', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('hands out no bookings when none were made', () => {
    expect(getExpertBookings()).toEqual([]);
  });

  it('hands out no field history when none was logged', () => {
    expect(getFieldHistoryEntries()).toEqual([]);
  });

  it('does not assume a district, village, market or crop', () => {
    const geo = getGeoPreference();
    expect(geo.state).toBe('');
    expect(geo.district).toBe('');
    expect(geo.village).toBe('');
    expect(geo.preferredMarket).toBe('');
    expect(geo.primaryCrop).toBe('');
  });

  it('hands out no crops or polls on a fresh device', () => {
    expect(getCropPlans()).toEqual([]);
    expect(getPolls()).toEqual([]);
  });
});
