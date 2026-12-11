import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { CropRotationOptimizer } from './CropRotationOptimizer';

describe('CropRotationOptimizer', () => {
  it('builds a deterministic plan and explains each choice', async () => {
    const user = userEvent.setup();
    render(<CropRotationOptimizer />);

    await user.click(screen.getByRole('button', { name: /Build plan/i }));

    expect(screen.getByText(/nothing here is random/i)).toBeInTheDocument();
    expect(screen.getAllByText(/legume/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/What this plan is not/i)).toBeInTheDocument();
  });

  it('shows the same plan for the same inputs', async () => {
    const user = userEvent.setup();
    const first = render(<CropRotationOptimizer />);
    await user.click(screen.getByRole('button', { name: /Build plan/i }));
    const a = first.container.textContent;
    first.unmount();

    const second = render(<CropRotationOptimizer />);
    await user.click(screen.getByRole('button', { name: /Build plan/i }));
    expect(second.container.textContent).toBe(a);
  });

  it('carries no invented scores, yields or compatibility percentages', async () => {
    const user = userEvent.setup();
    render(<CropRotationOptimizer />);

    await user.click(screen.getByRole('button', { name: /Build plan/i }));
    expect(screen.queryByText(/Sustainability Score/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/quintals\/hectare/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/AI-powered/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Intercropping/i }));
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });
});
