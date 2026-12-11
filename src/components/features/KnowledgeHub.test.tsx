import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { KnowledgeHub } from './KnowledgeHub';

describe('KnowledgeHub', () => {
  it('lists the material that actually exists', async () => {
    const user = userEvent.setup();
    render(<KnowledgeHub />);

    expect(screen.getByText(/Farm Intellect Boosts Yields/)).toBeInTheDocument();
    expect(screen.getByText(/AI Plant Diagnosis & Market Alerts/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Infographics/i }));
    expect(screen.getByText(/Farm Intellect: Revolutionizing Agriculture/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Slides/i }));
    expect(screen.getByText(/Smart Crop Intelligence/)).toBeInTheDocument();
  });

  it('does not link a placeholder group, an unanswered phone number or an unrelated video', async () => {
    const user = userEvent.setup();
    render(<KnowledgeHub />);

    await user.click(screen.getByRole('tab', { name: /Videos/i }));
    expect(screen.getByText(/No videos are listed yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/Wheat Farming Best Practices/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Drip Irrigation Setup/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Organic Pest Control/)).not.toBeInTheDocument();

    expect(screen.queryByText(/Punjab Farmers/)).not.toBeInTheDocument();
    expect(screen.queryByText(/WhatsApp Expert Support/)).not.toBeInTheDocument();

    const html = document.body.innerHTML;
    expect(html).not.toContain('dQw4w9WgXcQ');
    expect(html).not.toContain('9876543210');
    expect(html).not.toContain('t.me/farmer_community');
  });
});
