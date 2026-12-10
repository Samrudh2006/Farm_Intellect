import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const stored: unknown[] = [];
const savePolls = vi.fn();

vi.mock('@/lib/phase1-storage', () => ({
  getPolls: () => stored,
  savePolls: (polls: unknown[]) => savePolls(polls),
}));

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: { name: 'Test', role: 'farmer', location: '' } }),
}));
vi.mock('@/components/layout/Header', () => ({ Header: () => null }));
vi.mock('@/components/layout/Sidebar', () => ({ Sidebar: () => null }));

const Polls = (await import('./Polls')).default;

const renderPage = () =>
  render(
    <MemoryRouter>
      <Polls />
    </MemoryRouter>,
  );

describe('Polls page', () => {
  beforeEach(() => {
    stored.length = 0;
    savePolls.mockClear();
  });

  it('shows no invented polls or vote counts', () => {
    renderPage();

    expect(screen.queryByText(/Best Crop for Rabi Season 2024/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/234/)).not.toBeInTheDocument();
    expect(screen.getAllByText(/no active polls/i).length).toBeGreaterThan(0);
  });

  it('saves a created poll and refuses one without options', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getAllByRole('button', { name: /create a poll/i })[0]);
    await user.click(screen.getByRole('button', { name: /^save poll$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/give the poll a question/i);
    expect(savePolls).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/question/i), 'Which crop for Rabi?');
    await user.type(screen.getByLabelText('Option 1'), 'Wheat');
    await user.type(screen.getByLabelText('Option 2'), 'Chickpea');
    await user.click(screen.getByRole('button', { name: /^save poll$/i }));

    expect(savePolls).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Which crop for Rabi?')).toBeInTheDocument();
    expect(screen.getByText('Chickpea')).toBeInTheDocument();
  });

  it('records the vote on the device and says there are no community totals', async () => {
    stored.push({
      id: 'poll-1',
      title: 'Which crop for Rabi?',
      description: '',
      category: 'crop_selection',
      options: [
        { id: 'o1', text: 'Wheat' },
        { id: 'o2', text: 'Chickpea' },
      ],
      endDate: null,
      createdAt: '2026-12-10T00:00:00.000Z',
      voteOptionId: null,
    });
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /vote for wheat/i }));

    expect(savePolls).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/your vote/i)).toBeInTheDocument();
    expect(screen.getByText(/not shared with other farmers/i)).toBeInTheDocument();
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });
});
