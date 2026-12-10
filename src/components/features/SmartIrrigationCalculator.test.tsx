import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: { name: 'Test', role: 'farmer', location: 'Guntur, Andhra Pradesh' } }),
}));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));

const { SmartIrrigationCalculator } = await import('./SmartIrrigationCalculator');

describe('SmartIrrigationCalculator schedule tab', () => {
  it('does not list irrigations nobody scheduled', async () => {
    const user = userEvent.setup();
    render(<SmartIrrigationCalculator />);
    await user.click(screen.getByRole('tab', { name: /schedule/i }));

    expect(screen.queryByText(/Wheat Field A/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Rice Field B/)).not.toBeInTheDocument();
    expect(screen.queryByText(/1,200L/)).not.toBeInTheDocument();
    expect(screen.queryByText(/2,800L/)).not.toBeInTheDocument();
    expect(screen.getByText(/nothing scheduled yet/i)).toBeInTheDocument();
  });
});
