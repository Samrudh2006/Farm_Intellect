import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => {
  const empty = { data: [], count: 0, error: null };
  const query: any = {
    select: () => query,
    then: (resolve: (value: unknown) => unknown) => Promise.resolve(empty).then(resolve),
  };
  return { hasSupabaseEnv: false, supabase: { from: () => query } };
});

const { EnhancedAnalytics } = await import('./EnhancedAnalytics');

describe('EnhancedAnalytics', () => {
  beforeAll(() => {
    // recharts measures its container, which jsdom does not implement
    (globalThis as any).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  it('dates the support prices instead of calling them the current season', () => {
    render(<EnhancedAnalytics />);

    expect(screen.queryByText(/MSP 2024-25 Reference/)).not.toBeInTheDocument();
    expect(screen.getByText(/MSP as recorded for 2024-25/i)).toBeInTheDocument();
    expect(screen.getByText(/not this season's/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Recorded 1 Dec 2024/i).length).toBeGreaterThan(0);
  });

  it('does not offer a date range that changes nothing', () => {
    render(<EnhancedAnalytics />);

    expect(screen.queryByText(/Last 30 days/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Last 7 days/)).not.toBeInTheDocument();
    expect(screen.getByText(/not a date range/i)).toBeInTheDocument();
  });
});
