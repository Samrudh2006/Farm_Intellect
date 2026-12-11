import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const profiles = [
  {
    user_id: 'u1',
    display_name: 'Lakshmi Devi',
    email: 'lakshmi@example.com',
    phone: '+91 90000 00000',
    location: 'Guntur, Andhra Pradesh',
    avatar_url: null,
    created_at: '2026-01-04T00:00:00.000Z',
  },
  {
    user_id: 'u2',
    display_name: 'Ravi Teja',
    email: null,
    phone: null,
    location: 'Warangal, Telangana',
    avatar_url: null,
    created_at: '',
  },
];

vi.mock('@/integrations/supabase/client', () => {
  const rolesQuery: any = {
    select: () => rolesQuery,
    eq: () => Promise.resolve({ data: [{ user_id: 'u1' }, { user_id: 'u2' }], error: null }),
  };
  const profilesQuery: any = {
    select: () => profilesQuery,
    in: () => Promise.resolve({ data: profiles, error: null }),
  };
  return {
    hasSupabaseEnv: true,
    supabase: { from: (table: string) => (table === 'user_roles' ? rolesQuery : profilesQuery) },
  };
});

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({
    user: { name: 'Anil Traders', role: 'merchant', email: '', phone: '', location: '' },
  }),
}));

const headerUser = vi.fn();
vi.mock('@/components/layout/Header', () => ({
  Header: (props: any) => {
    headerUser(props);
    return null;
  },
}));
vi.mock('@/components/layout/Sidebar', () => ({ Sidebar: () => null }));

const MerchantFarmers = (await import('./MerchantFarmers')).default;

describe('MerchantFarmers page', () => {
  beforeEach(() => {
    headerUser.mockClear();
  });

  it('shows the farmers who registered, not an invented network', async () => {
    render(<MerchantFarmers />);

    expect(await screen.findByText('Lakshmi Devi')).toBeInTheDocument();
    expect(screen.getByText('Ravi Teja')).toBeInTheDocument();
    expect(screen.queryByText(/verified farmers/i)).not.toBeInTheDocument();
  });

  it('does not invent a "Since" date when the profile has none', async () => {
    render(<MerchantFarmers />);

    await screen.findByText('Ravi Teja');
    expect(screen.getAllByText(/^Since/)).toHaveLength(1);
    expect(screen.queryByText(/Invalid Date/)).not.toBeInTheDocument();
  });

  it('passes the signed-in merchant to the header instead of a fixed name', async () => {
    render(<MerchantFarmers />);

    await screen.findByText('Lakshmi Devi');
    expect(headerUser).toHaveBeenCalledWith(expect.objectContaining({ user: expect.objectContaining({ name: 'Anil Traders' }) }));
    expect(headerUser).toHaveBeenCalledWith(expect.not.objectContaining({ notificationCount: 3 }));
  });
});
