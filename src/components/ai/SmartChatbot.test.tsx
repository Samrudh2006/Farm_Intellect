import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { cropDiseases } from '@/data/cropDiseases';

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: () => {} }) }));
vi.mock('@/lib/aiStream', () => ({
  // the AI path returns nothing here, so the local reference answer is what renders
  streamChat: async ({ onDone }: { onDone: () => void }) => {
    onDone();
  },
}));

const { SmartChatbot } = await import('./SmartChatbot');

describe('SmartChatbot', () => {
  it('does not put a confidence percentage on any answer', () => {
    render(<SmartChatbot />);

    expect(screen.queryByText(/Confidence:/i)).not.toBeInTheDocument();
  });

  it('names the real number of diseases in the reference', async () => {
    const user = userEvent.setup();
    render(<SmartChatbot />);

    await user.type(screen.getByPlaceholderText(/ask about crops/i), 'asdfgh');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(document.body.textContent ?? '').toContain(
        `${cropDiseases.length} diseases in the local reference`,
      );
    });
    expect(document.body.textContent ?? '').not.toContain('38+ diseases');
  });
});
