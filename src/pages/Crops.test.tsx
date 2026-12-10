import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const rows: Record<string, unknown>[] = [];
const insert = vi.fn(async (payload: Record<string, unknown>) => {
  rows.push({ id: 'new', status: 'planned', ...payload });
  return { error: null };
});

vi.mock('@/integrations/supabase/client', () => {
  const query = {
    select: () => query,
    eq: () => query,
    order: () => Promise.resolve({ data: rows, error: null }),
  };
  return {
    hasSupabaseEnv: true,
    supabase: { from: () => ({ ...query, insert }) },
  };
});

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' }, profile: null }),
}));

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: { name: 'Test', role: 'farmer', email: '', phone: '', location: '' } }),
}));

vi.mock('@/components/layout/Header', () => ({ Header: () => null }));
vi.mock('@/components/layout/Sidebar', () => ({ Sidebar: () => null }));
vi.mock('@/components/crops/SeasonalCropGuide', () => ({ SeasonalCropGuide: () => null }));

const Crops = (await import('./Crops')).default;

describe('Crops page', () => {
  beforeEach(() => {
    rows.length = 0;
    insert.mockClear();
  });

  it('shows an honest empty state instead of made-up crops', async () => {
    render(<Crops />);
    expect(await screen.findByText(/no crops recorded yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/winter wheat/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/field a/i)).not.toBeInTheDocument();
  });

  it('renders only the crops that were actually stored', async () => {
    rows.push({
      id: 'c1',
      crop_name: 'Paddy',
      season: 'Kharif',
      sowing_date: '2026-06-20',
      expected_harvest: '2026-11-01',
      area_acres: 3,
      status: 'growing',
      notes: null,
    });
    render(<Crops />);
    expect(await screen.findByText('Paddy')).toBeInTheDocument();
    expect(screen.getByText(/3 acres/)).toBeInTheDocument();
    expect(screen.getByText(/Kharif season/)).toBeInTheDocument();
  });

  it('will not save a crop without a name', async () => {
    const user = userEvent.setup();
    render(<Crops />);
    await screen.findByText(/no crops recorded yet/i);

    await user.click(screen.getByRole('button', { name: /crops.add_new/i }));
    await user.click(screen.getByRole('button', { name: /save crop/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/enter the crop name/i);
    expect(insert).not.toHaveBeenCalled();
  });

  it('saves a named crop with the area it was given', async () => {
    const user = userEvent.setup();
    render(<Crops />);
    await screen.findByText(/no crops recorded yet/i);

    await user.click(screen.getByRole('button', { name: /crops.add_new/i }));
    await user.type(screen.getByLabelText(/crop name/i), 'Paddy');
    await user.type(screen.getByLabelText(/area \(acres\)/i), '2.5');
    await user.click(screen.getByRole('button', { name: /save crop/i }));

    await waitFor(() => expect(insert).toHaveBeenCalledTimes(1));
    expect(insert.mock.calls[0][0]).toMatchObject({
      user_id: 'user-1',
      crop_name: 'Paddy',
      season: 'Rabi',
      area_acres: 2.5,
    });
  });
});
