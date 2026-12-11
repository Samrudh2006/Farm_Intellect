import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.fn(async () => ({
  data: {
    prices: [
      { crop: 'Wheat', state: 'Andhra Pradesh', retailPricePerKg: 32, unit: '₹/kg', retailRange: '₹30 - ₹35' },
      { crop: 'Rice', state: 'Andhra Pradesh', retailPricePerKg: 45, unit: '₹/kg', retailRange: null },
    ],
  },
  error: null,
}));

vi.mock('@/integrations/supabase/client', () => {
  const query: any = {
    select: () => query,
    eq: () => query,
    in: () => Promise.resolve({ data: [], error: null }),
    then: (resolve: (value: unknown) => unknown) =>
      Promise.resolve({ data: [], error: null }).then(resolve),
  };
  return {
    hasSupabaseEnv: true,
    supabase: { from: () => query, functions: { invoke } },
  };
});

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({
    user: { name: 'Samrudh', role: 'farmer', email: '', phone: '', location: 'Guntur, Andhra Pradesh' },
  }),
}));

vi.mock('@/components/layout/Header', () => ({ Header: () => null }));
vi.mock('@/components/layout/Sidebar', () => ({ Sidebar: () => null }));

const Merchants = (await import('./Merchants')).default;

describe('Merchants page', () => {
  beforeEach(() => {
    invoke.mockClear();
  });

  it('shows the published retail range, and says so when there is none', async () => {
    const user = userEvent.setup();
    render(<Merchants />);

    await user.click(screen.getByRole('tab', { name: /market prices/i }));

    expect(await screen.findByText(/Published retail range: ₹30 - ₹35/)).toBeInTheDocument();
    expect(
      await screen.findByText(/No retail range was published for this crop today/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/₹null/)).not.toBeInTheDocument();
  });

  it('lists the highest and lowest priced crops from the live prices', async () => {
    const user = userEvent.setup();
    render(<Merchants />);

    await user.click(screen.getByRole('tab', { name: /price highlights/i }));

    expect(await screen.findByText(/Highest retail price:/)).toBeInTheDocument();
    expect(screen.getByText(/Lowest retail price:/)).toBeInTheDocument();
    expect(screen.queryByText(/Widest price range/)).not.toBeInTheDocument();
  });
});
