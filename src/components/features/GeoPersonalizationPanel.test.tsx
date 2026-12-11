import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: { name: 'Samrudh', role: 'farmer', email: '', phone: '', location: 'Ludhiana, Punjab' } }),
}));

vi.mock('@/lib/phase1-storage', () => ({
  getGeoPreference: () => ({
    state: 'Punjab',
    district: 'Ludhiana',
    village: '',
    preferredMarket: 'Khanna',
    primaryCrop: 'Wheat',
    languageCode: 'en',
  }),
  saveGeoPreference: () => {},
}));

vi.mock('@/data/mandiPrices', () => ({
  getMandiPricesByState: () => ['Khanna'],
  getMandiPricesByMarket: () => [
    {
      commodity: 'Wheat',
      price: { market: 'Khanna', district: 'Ludhiana', state: 'Punjab', minPrice: 2275, maxPrice: 2650, modalPrice: 2400, date: '2024-12', arrivals: 2500 },
    },
  ],
}));

const { GeoPersonalizationPanel } = await import('./GeoPersonalizationPanel');

describe('GeoPersonalizationPanel mandi snapshot', () => {
  it('dates the prices and says they are not today\'s rates', () => {
    render(<GeoPersonalizationPanel />);

    expect(screen.getByText(/not today's rates/i)).toBeInTheDocument();
    expect(screen.getByText(/recorded 2024-12/)).toBeInTheDocument();
  });
});
