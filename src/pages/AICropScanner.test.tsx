import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { cropDiseases, getAllCropsWithDiseases, getCriticalDiseases } from '@/data/cropDiseases';

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: { id: 'user-1', role: 'farmer' } }),
}));

vi.mock('@/components/layout/Header', () => ({ Header: () => <div /> }));
vi.mock('@/components/layout/Sidebar', () => ({ Sidebar: () => <div /> }));

const { default: AICropScanner } = await import('./AICropScanner');

describe('AICropScanner', () => {
  it('reports reference counts instead of invented scan statistics', () => {
    render(<AICropScanner />);

    expect(screen.getByText('Disease entries')).toBeInTheDocument();
    expect(screen.getByText(String(cropDiseases.length))).toBeInTheDocument();
    expect(screen.getByText('Crops covered')).toBeInTheDocument();
    expect(screen.getByText(String(getAllCropsWithDiseases().length))).toBeInTheDocument();
    expect(screen.getByText('Critical severity')).toBeInTheDocument();
    expect(screen.getByText(String(getCriticalDiseases().length))).toBeInTheDocument();

    expect(screen.queryByText('Total Scans')).not.toBeInTheDocument();
    expect(screen.queryByText('AI Accuracy')).not.toBeInTheDocument();
    expect(screen.queryByText(/1247/)).not.toBeInTheDocument();
    expect(screen.queryByText(/94\.2/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Prevention Tips/)).not.toBeInTheDocument();
  });

  it('does not list scans by people who do not exist', () => {
    render(<AICropScanner />);

    expect(screen.queryByText(/Rajesh Kumar/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Priya Singh/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Mohan Patel/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Recent Scans/)).not.toBeInTheDocument();
    expect(screen.getByText(/Scans are not saved/i)).toBeInTheDocument();
  });
});
