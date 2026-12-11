import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const stored: Record<string, unknown>[] = [];
const saveForumPosts = vi.fn();

vi.mock('@/lib/phase1-storage', () => ({
  getForumPosts: () => stored,
  saveForumPosts: (posts: unknown[]) => saveForumPosts(posts),
}));

const { CommunityForum } = await import('./CommunityForum');

describe('CommunityForum', () => {
  beforeEach(() => {
    stored.length = 0;
    saveForumPosts.mockClear();
  });

  it('shows no invented posts or comments from people who do not exist', () => {
    render(<CommunityForum />);

    expect(screen.getByText(/no posts yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/Rajesh Kumar/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Dr. Priya Sharma/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Best practices for wheat cultivation/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/aphid infestation in cotton/i)).not.toBeInTheDocument();
    expect(screen.getByText(/stay in this browser/i)).toBeInTheDocument();
  });

  it('saves a post the farmer writes and shows it', async () => {
    const user = userEvent.setup();
    render(<CommunityForum />);

    await user.click(screen.getAllByRole('button', { name: /create post/i })[0]);
    await user.type(screen.getByPlaceholderText(/enter post title/i), 'Which paddy variety for late Kharif?');
    await user.type(screen.getByPlaceholderText(/describe your question/i), 'My field floods in September.');
    // header, then the form's submit, then Cancel, then the empty-state button
    await user.click(screen.getAllByRole('button', { name: /create post/i })[1]);

    expect(saveForumPosts).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Which paddy variety for late Kharif?')).toBeInTheDocument();
  });

  it('shows a saved post on the next visit', () => {
    stored.push({
      id: 'p1',
      title: 'Saved post',
      content: 'Written yesterday.',
      category: 'general-discussion',
      tags: [],
      createdAt: '2026-12-10T05:00:00.000Z',
      likes: 0,
      views: 0,
    });

    render(<CommunityForum />);
    expect(screen.getByText('Saved post')).toBeInTheDocument();
  });
});
