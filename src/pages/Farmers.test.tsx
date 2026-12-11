import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: { id: 'user-1', role: 'merchant', name: 'Test Merchant' } }),
}));
vi.mock('@/components/layout/Header', () => ({ Header: () => <div /> }));
vi.mock('@/components/layout/Sidebar', () => ({ Sidebar: () => <div /> }));

const { default: Farmers } = await import('./Farmers');

describe('Farmers', () => {
  it('does not list invented farmers with contact details', () => {
    render(<Farmers />);

    for (const name of ['Rajesh Kumar', 'Suresh Singh', 'Harpreet Kaur', 'Mohan Patel', 'Priya Singh']) {
      expect(screen.queryByText(name)).not.toBeInTheDocument();
    }
    expect(screen.queryByText(/98765 43210/)).not.toBeInTheDocument();
    expect(screen.queryByText(/rajesh\.farmer@email\.com/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Merchant User/)).not.toBeInTheDocument();
  });

  it('says the list is empty and what a record will hold', () => {
    render(<Farmers />);

    expect(screen.getByText(/No partner farmers recorded yet/i)).toBeInTheDocument();
    expect(screen.getByText(/Crops for sale/i)).toBeInTheDocument();
    expect(screen.getByText(/does not invent farmers/i)).toBeInTheDocument();
  });
});
