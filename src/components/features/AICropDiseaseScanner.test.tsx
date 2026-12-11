import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

const invokeAI = vi.fn();

vi.mock('@/lib/aiStream', () => ({ invokeAI: (args: unknown) => invokeAI(args) }));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (k: string) => k }) }));

const { AICropDiseaseScanner } = await import('./AICropDiseaseScanner');

describe('AICropDiseaseScanner', () => {
  it('asks for a description instead of diagnosing invented symptoms', async () => {
    const user = userEvent.setup();
    invokeAI.mockResolvedValue('DISEASE: Leaf rust\nSEVERITY: high\nTREATMENT: Spray\nPREVENTION: Rotate');
    render(<AICropDiseaseScanner />);

    // no symptoms typed: the analysis must not run at all
    const buttons = screen.getAllByRole('button');
    await user.click(buttons.find((b) => /Start AI Analysis/i.test(b.textContent || ''))!);
    expect(invokeAI).not.toHaveBeenCalled();
    expect(screen.getByText(/Describe the symptoms you can see/i)).toBeInTheDocument();
  });

  it('shows only what the model returned, with no invented confidence', async () => {
    const user = userEvent.setup();
    invokeAI.mockResolvedValue('DISEASE: Leaf rust\nTREATMENT: Spray copper\nPREVENTION: Rotate crops');
    render(<AICropDiseaseScanner />);

    await user.type(screen.getByPlaceholderText(/Yellow spots on leaves/i), 'Orange pustules on wheat leaves');
    const buttons = screen.getAllByRole('button');
    await user.click(buttons.find((b) => /Start AI Analysis/i.test(b.textContent || ''))!);

    expect(await screen.findByText('Leaf rust')).toBeInTheDocument();
    expect(screen.queryByText(/confident/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/85%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/MEDIUM/)).not.toBeInTheDocument();
    expect(screen.getAllByText(/Spray copper/).length).toBeGreaterThan(0);
  });
});
