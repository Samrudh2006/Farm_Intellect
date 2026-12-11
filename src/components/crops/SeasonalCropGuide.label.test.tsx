import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SeasonalCropGuide } from './SeasonalCropGuide';

describe('SeasonalCropGuide details button', () => {
  it('swaps its own label when the card expands', () => {
    render(<SeasonalCropGuide />);
    const buttons = screen.getAllByRole('button', { name: /details/i });
    expect(buttons.length).toBeGreaterThan(0);
    const first = buttons[0];
    expect(first.textContent).toBe('View Details');
    expect(first.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(first);
    const after = screen.getAllByRole('button', { name: /details/i })[0];
    expect(after.getAttribute('aria-expanded')).toBe('true');
    expect(after.textContent).toBe('Hide Details');
  });
});
