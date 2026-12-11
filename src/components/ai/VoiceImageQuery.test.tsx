import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const streamChat = vi.fn(async ({ onDelta, onDone }: { onDelta: (t: string) => void; onDone: () => void }) => {
  onDelta('Leaf shows early blight.');
  onDone();
});

vi.mock('@/lib/aiStream', () => ({
  streamChat: (args: unknown) => streamChat(args),
}));

vi.mock('@/lib/diseaseModel', () => ({
  loadDiseaseModel: vi.fn(async () => undefined),
  classifyBase64Image: vi.fn(),
  isModelReady: () => false,
}));

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

const { VoiceImageQuery } = await import('./VoiceImageQuery');

describe('VoiceImageQuery photo analysis', () => {
  beforeEach(() => {
    streamChat.mockClear();
  });

  it('sends the uploaded photo with the question', async () => {
    const user = userEvent.setup();
    render(<VoiceImageQuery />);
    await user.click(screen.getByRole('tab', { name: /image analysis/i }));

    const file = new File([new Uint8Array([1, 2, 3])], 'leaf.png', { type: 'image/png' });
    const input = (await waitFor(() => {
      const el = document.querySelector('input[type="file"]');
      if (!el) throw new Error('file input not mounted');
      return el;
    })) as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });

    const analyze = await screen.findByRole('button', { name: /analyze image/i });
    fireEvent.click(analyze);

    await waitFor(() => expect(streamChat).toHaveBeenCalledTimes(1));

    const args = streamChat.mock.calls[0][0] as {
      mode: string;
      imageBase64?: string;
      imageMimeType?: string;
      messages: { content: string }[];
    };

    expect(args.mode).toBe('disease');
    expect(args.imageMimeType).toBe('image/png');
    expect(args.imageBase64).toBeTruthy();
    expect(args.imageBase64).not.toMatch(/^data:/);
    expect(args.messages[0].content).toMatch(/photo/i);
  });
});
