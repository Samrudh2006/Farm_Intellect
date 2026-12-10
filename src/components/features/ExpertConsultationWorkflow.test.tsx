import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/phase1-storage', () => ({
  getExpertBookings: () => [],
  appendExpertBooking: vi.fn(),
}));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));

const { ExpertConsultationWorkflow } = await import('./ExpertConsultationWorkflow');

describe('ExpertConsultationWorkflow', () => {
  it('shows no booked consultation that nobody made', () => {
    render(<ExpertConsultationWorkflow />);

    expect(screen.getByText(/no consultations booked yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/Dr\. Kavita Sharma/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Dr\. Arjun Patel/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Dr\. Meera Singh/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Recurring leaf spot symptoms/)).not.toBeInTheDocument();
  });

  it('asks who should review the request instead of offering invented experts', () => {
    render(<ExpertConsultationWorkflow />);

    const field = screen.getByLabelText(/expert or clinic/i) as HTMLInputElement;
    expect(field.value).toBe('');
  });
});
