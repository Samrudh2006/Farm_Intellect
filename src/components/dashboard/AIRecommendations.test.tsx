import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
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

const { AIRecommendations } = await import('./AIRecommendations');

const renderWidget = () =>
  render(
    <MemoryRouter>
      <AIRecommendations />
    </MemoryRouter>,
  );

describe('Dashboard Insights tab', () => {
  beforeEach(() => {
    cropRows.length = 0;
    readError = null;
  });

  it('shows no invented recommendations or confidence scores on an empty account', async () => {
    renderWidget();

    expect(await screen.findByText(/no crop records yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/increase irrigation/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nitrogen boost/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/monitor for aphids/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/confidence/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^apply$/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/view all recommendations/i)).not.toBeInTheDocument();
  });

  it('shows a stored crop with the dates that were recorded', async () => {
    const soon = new Date();
    soon.setDate(soon.getDate() + 10);
    const isoDay = `${soon.getFullYear()}-${String(soon.getMonth() + 1).padStart(2, '0')}-${String(soon.getDate()).padStart(2, '0')}`;
    cropRows.push({
      id: 'c1',
      crop_name: 'Paddy',
      season: 'Kharif',
      sowing_date: '2026-06-20',
      expected_harvest: isoDay,
      area_acres: 3,
      status: 'growing',
      notes: null,
    });

    renderWidget();

    expect(await screen.findByText('Paddy')).toBeInTheDocument();
    expect(screen.getByText(/Kharif - 3 acres/)).toBeInTheDocument();
    expect(screen.getByText(/\(10 days\)/)).toBeInTheDocument();
    expect(screen.getByText(/no notes/i)).toBeInTheDocument();
  });

  it('says so when the crop records cannot be read', async () => {
    readError = { message: 'permission denied for table crop_plans' };
    renderWidget();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/could not read your crop records/i);
  });
});
