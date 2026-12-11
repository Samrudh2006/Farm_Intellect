import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

const { default: PunjabSpecific } = await import('./PunjabSpecific');

describe('PunjabSpecific', () => {
  it('shows no scheme, amount or deadline that has expired or cannot be checked', () => {
    render(
      <MemoryRouter>
        <PunjabSpecific />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/Punjab Crop Diversification Scheme/)).not.toBeInTheDocument();
    expect(screen.queryByText(/₹17,500\/hectare/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Deadline:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/March 2024/)).not.toBeInTheDocument();
    expect(screen.queryByText(/December 2024/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /apply now/i })).not.toBeInTheDocument();
    expect(screen.getByText(/no scheme details are recorded here/i)).toBeInTheDocument();
  });

  it('does not score crop suitability or quote a market price it cannot back', () => {
    render(
      <MemoryRouter>
        <PunjabSpecific />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/% suitable/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Excellent/)).not.toBeInTheDocument();
    expect(screen.queryByText(/₹2,150\/quintal/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Avg Yield/)).not.toBeInTheDocument();
    expect(screen.getByText('PBW 725')).toBeInTheDocument();
    expect(screen.getAllByText(/crops grown here/i).length).toBeGreaterThan(0);
  });
});
