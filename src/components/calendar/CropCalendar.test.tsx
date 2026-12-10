import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CropCalendar } from './CropCalendar';

describe('CropCalendar', () => {
  it('starts empty instead of showing crops the farmer never planted', () => {
    render(<CropCalendar />);

    expect(screen.getByText(/no crop entries yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/HD-2967/)).not.toBeInTheDocument();
    expect(screen.queryByText(/First irrigation/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Apply nitrogen fertilizer/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Pruning and staking/)).not.toBeInTheDocument();
  });
});
