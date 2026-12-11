import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const cropRows: Record<string, unknown>[] = [];
let readError: { message: string } | null = null;

vi.mock('@/integrations/supabase/client', () => {
  const query = {
    select: () => query,
    eq: () => query,
    order: async () => ({ data: cropRows, error: readError }),
  };
  return { hasSupabaseEnv: true, supabase: { from: () => query } };
});

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }));

const { SmartInsights } = await import('./SmartInsights');

describe('SmartInsights', () => {
  beforeEach(() => {
    cropRows.length = 0;
    readError = null;
  });

  it('shows no invented warnings on an account with no crops', async () => {
    render(<SmartInsights />);

    expect(await screen.findByText(/nothing to act on right now/i)).toBeInTheDocument();
    expect(screen.queryByText(/frost warning/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/mustard prices/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/PM-KISAN/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/LIVE/i)).not.toBeInTheDocument();
  });

  it('reports a real harvest window from the stored crop', async () => {
    const soon = new Date();
    soon.setDate(soon.getDate() + 5);
    const isoDay = `${soon.getFullYear()}-${String(soon.getMonth() + 1).padStart(2, '0')}-${String(soon.getDate()).padStart(2, '0')}`;
    cropRows.push({
      id: 'c1',
      crop_name: 'Paddy',
      season: 'Rabi',
      sowing_date: '2026-06-20',
      expected_harvest: isoDay,
      area_acres: 2.5,
      status: 'growing',
      notes: null,
    });

    render(<SmartInsights />);

    expect(await screen.findByText(/Paddy harvest window is in 5 days/i)).toBeInTheDocument();
    expect(screen.queryByText(/frost warning/i)).not.toBeInTheDocument();
  });

  it('says so when the crop records cannot be read', async () => {
    readError = { message: 'permission denied for table crop_plans' };
    render(<SmartInsights />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/could not read your crop records/i);
  });
});
