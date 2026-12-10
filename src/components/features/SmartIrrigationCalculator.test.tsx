import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let invokeResult: { data: unknown; error: unknown } = { data: null, error: { message: 'unavailable' } };
const invoke = vi.fn(async () => invokeResult);

vi.mock('@/integrations/supabase/client', () => ({
  hasSupabaseEnv: true,
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...(args as [])) } },
}));

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: { name: 'Test', role: 'farmer', location: 'Guntur, Andhra Pradesh' } }),
}));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));

const { SmartIrrigationCalculator } = await import('./SmartIrrigationCalculator');

const reading = {
  current: { main: { temp: 31, humidity: 72 }, wind: { speed: 3 } },
  forecast: { list: [{ rain: { '3h': 2 } }] },
};

describe('SmartIrrigationCalculator weather panel', () => {
  beforeEach(() => {
    invoke.mockClear();
    invokeResult = { data: null, error: { message: 'unavailable' } };
  });

  it('shows no invented readings and no live label before a fetch returns', async () => {
    const user = userEvent.setup();
    render(<SmartIrrigationCalculator />);

    await user.click(screen.getByRole('tab', { name: /weather/i }));

    expect(await screen.findByText(/no weather reading yet/i)).toBeInTheDocument();
    expect(screen.getByText(/no reading loaded/i)).toBeInTheDocument();
    expect(screen.queryByText(/28°C/)).not.toBeInTheDocument();
    expect(screen.queryByText(/65%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/12 km\/h/)).not.toBeInTheDocument();
    expect(screen.queryByText(/live weather feed/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/AI-powered/i)).not.toBeInTheDocument();
  });

  it('shows the fetched reading and when it was fetched', async () => {
    invokeResult = { data: reading, error: null };
    const user = userEvent.setup();
    render(<SmartIrrigationCalculator />);

    await user.click(screen.getByRole('tab', { name: /weather/i }));

    expect(await screen.findByText('31°C')).toBeInTheDocument();
    expect(screen.getByText('72%')).toBeInTheDocument();
    expect(screen.getByText(/reading fetched at/i)).toBeInTheDocument();
    expect(screen.queryByText(/live weather feed/i)).not.toBeInTheDocument();
  });

  it('will not calculate without a reading, and says why', async () => {
    const user = userEvent.setup();
    render(<SmartIrrigationCalculator />);

    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole('button', { name: /calculate irrigation/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/a weather reading is needed/i);
  });

  it('fetches once on open instead of polling', async () => {
    render(<SmartIrrigationCalculator />);
    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(invoke).toHaveBeenCalledTimes(1);
  });
});
