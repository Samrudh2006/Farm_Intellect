import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const geo = { state: 'Punjab', district: 'Ludhiana', village: '', preferredMarket: 'Khanna', primaryCrop: 'Wheat', languageCode: 'en' };

vi.mock('@/lib/phase1-storage', () => ({
  getCropPlans: () => [],
  getFieldHistoryEntries: () => [],
  getGeoPreference: () => geo,
  getExpertBookings: () => [],
  getDismissedAlertIds: () => [],
  dismissAlert: () => {},
  restoreDismissedAlerts: () => {},
}));

vi.mock('@/data/mandiPrices', () => ({
  getMandiPricesByMarket: () => [
    { commodity: 'Wheat', price: { market: 'Khanna', district: 'Ludhiana', state: 'Punjab', minPrice: 2275, maxPrice: 2650, modalPrice: 2100, date: '2024-12', arrivals: 2500 } },
  ],
  getMandiPricesByCommodity: () => ({ commodity: 'Wheat', mspPrice: 2275 }),
}));

const { AlertEnginePanel } = await import('./AlertEnginePanel');

describe('AlertEnginePanel market alert', () => {
  beforeEach(() => {
    geo.preferredMarket = 'Khanna';
  });

  it('dates the mandi comparison instead of calling it today\'s trade', () => {
    render(<AlertEnginePanel />);

    expect(screen.getByText(/traded below MSP in the 2024-12 price record/i)).toBeInTheDocument();
    expect(screen.getByText(/not today's rate/i)).toBeInTheDocument();
    expect(screen.queryByText(/mandi is trading around/i)).not.toBeInTheDocument();
  });
});
