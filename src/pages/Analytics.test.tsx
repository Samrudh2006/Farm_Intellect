import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { cropDiseases, getAllCropsWithDiseases } from '@/data/cropDiseases';

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: { id: 'user-1', role: 'expert', name: 'Test Expert' } }),
}));
vi.mock('@/components/layout/Header', () => ({ Header: () => <div /> }));
vi.mock('@/components/layout/Sidebar', () => ({ Sidebar: () => <div /> }));

const { default: Analytics } = await import('./Analytics');

describe('Analytics', () => {
  it('counts what the datasets hold', () => {
    render(<Analytics />);

    expect(screen.getByText('Crops in the reference')).toBeInTheDocument();
    expect(screen.getAllByText(String(getAllCropsWithDiseases().length)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(String(cropDiseases.length)).length).toBeGreaterThan(0);
    expect(screen.getByText('Crop disease reference')).toBeInTheDocument();
  });

  it('says no farmer records exist instead of inventing a population', () => {
    render(<Analytics />);

    expect(screen.getByText('Farmer records')).toBeInTheDocument();
    expect(screen.getByText(/No farmer records exist yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/2,847/)).not.toBeInTheDocument();
    expect(screen.queryByText(/45,280/)).not.toBeInTheDocument();
    expect(screen.queryByText(/94\.2/)).not.toBeInTheDocument();
    expect(screen.queryByText(/1\.2Cr/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Punjab/)).not.toBeInTheDocument();
  });

  it('names the metrics it deliberately does not show', async () => {
    const user = userEvent.setup();
    render(<Analytics />);

    await user.click(screen.getByRole('tab', { name: /Not computed/i }));
    expect(screen.getByText(/Nothing here is measured from farm records/i)).toBeInTheDocument();
    expect(screen.getByText(/Success rate and other outcome scores/i)).toBeInTheDocument();
    expect(screen.queryByText(/Market Trends & Predictions/i)).not.toBeInTheDocument();
  });
});
