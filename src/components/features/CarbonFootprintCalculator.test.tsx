import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { CarbonFootprintCalculator } from './CarbonFootprintCalculator';

describe('CarbonFootprintCalculator', () => {
  it('estimates from the inputs and shows the factor behind each line', async () => {
    const user = userEvent.setup();
    render(<CarbonFootprintCalculator />);

    await user.click(screen.getByRole('button', { name: /Estimate emissions/i }));
    await user.click(screen.getByRole('tab', { name: /Estimate/i }));

    expect(screen.getByText(/Estimated total/i)).toBeInTheDocument();
    expect(screen.getByText(/Crop production/i)).toBeInTheDocument();
    expect(screen.getAllByText(/t CO2e per hectare/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/not a measured inventory/i)).toBeInTheDocument();
  });

  it('does not promise carbon credits, a market value or a savings percentage', async () => {
    const user = userEvent.setup();
    render(<CarbonFootprintCalculator />);

    await user.click(screen.getByRole('button', { name: /Estimate emissions/i }));
    await user.click(screen.getByRole('tab', { name: /Estimate/i }));

    const html = document.body.innerHTML;
    expect(screen.queryByText(/Carbon Credit Program/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Available for trading/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Market Value/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Sustainability Score/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Reduction Potential/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Optimized/i)).not.toBeInTheDocument();
    expect(html).not.toContain('₹120');
    expect(html).not.toContain('Available for trading');
    expect(html).not.toContain('potential reduction');
  });
});
