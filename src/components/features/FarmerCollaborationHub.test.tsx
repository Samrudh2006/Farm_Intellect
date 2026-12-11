import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const storedPosts: Record<string, unknown>[] = [];
const storedComments: Record<string, unknown>[] = [];
const storedLikes: string[] = [];
const saveForumPosts = vi.fn((posts: Record<string, unknown>[]) => {
  storedPosts.length = 0;
  storedPosts.push(...posts);
});

vi.mock('@/lib/phase1-storage', () => ({
  getForumPosts: () => storedPosts,
  saveForumPosts: (posts: Record<string, unknown>[]) => saveForumPosts(posts),
  getForumComments: (postId?: string) =>
    postId ? storedComments.filter((comment) => comment.postId === postId) : storedComments,
  appendForumComment: (comment: Record<string, unknown>) => storedComments.push(comment),
  getLikedForumPostIds: () => storedLikes,
  toggleForumPostLike: (postId: string) => {
    const alreadyLiked = storedLikes.includes(postId);
    const updated = storedPosts.map((post) =>
      post.id === postId
        ? { ...post, likes: Number(post.likes) + (alreadyLiked ? -1 : 1) }
        : post
    );
    storedPosts.length = 0;
    storedPosts.push(...updated);
    if (alreadyLiked) storedLikes.splice(storedLikes.indexOf(postId), 1);
    else storedLikes.push(postId);
    return updated;
  },
  getExpertBookings: () => [],
}));

const { FarmerCollaborationHub } = await import('./FarmerCollaborationHub');

describe('FarmerCollaborationHub', () => {
  beforeEach(() => {
    storedPosts.length = 0;
    storedComments.length = 0;
    storedLikes.length = 0;
    saveForumPosts.mockClear();
  });

  it('shows no invented posts, experts, ratings or leaderboard standings', () => {
    render(<FarmerCollaborationHub />);

    expect(screen.getByText(/no posts yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/Rajesh Kumar/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Dr\. Ramesh Chand/)).not.toBeInTheDocument();
    expect(screen.queryByText(/1247 consultations/)).not.toBeInTheDocument();
    expect(screen.queryByText(/2847 pts/)).not.toBeInTheDocument();
    expect(screen.queryByText(/2 hours ago/)).not.toBeInTheDocument();
  });

  it('states that no expert profile is listed', async () => {
    const user = userEvent.setup();
    render(<FarmerCollaborationHub />);

    await user.click(screen.getByRole('tab', { name: /consultations/i }));

    expect(screen.getByText(/no expert profiles are listed here/i)).toBeInTheDocument();
    expect(screen.getByText(/no consultations requested yet/i)).toBeInTheDocument();
  });

  it('saves the post the farmer writes and shows it in the feed', async () => {
    const user = userEvent.setup();
    render(<FarmerCollaborationHub />);

    await user.click(screen.getByRole('tab', { name: /^share$/i }));
    await user.type(screen.getByLabelText(/post content/i), 'My cotton leaves turned yellow after the rain.');
    await user.click(screen.getByRole('button', { name: /save post/i }));

    expect(saveForumPosts).toHaveBeenCalledTimes(1);
    expect(storedPosts).toHaveLength(1);
    expect(storedPosts[0].content).toBe('My cotton leaves turned yellow after the rain.');

    await user.click(screen.getByRole('tab', { name: /^feed$/i }));
    expect(screen.getByText('My cotton leaves turned yellow after the rain.')).toBeInTheDocument();
  });

  it('keeps a like on the stored post and counts it once', async () => {
    const user = userEvent.setup();
    storedPosts.push({
      id: 'p1',
      title: 'Paddy sowing',
      content: 'Sowed paddy on 4 acres.',
      category: 'success',
      tags: [],
      createdAt: '2026-12-10T05:00:00.000Z',
      likes: 0,
      views: 0,
    });

    render(<FarmerCollaborationHub />);

    await user.click(screen.getByRole('button', { name: /like post/i }));
    expect(storedLikes).toEqual(['p1']);
    expect(storedPosts[0].likes).toBe(1);

    await user.click(screen.getByRole('button', { name: /like post/i }));
    expect(storedLikes).toEqual([]);
    expect(storedPosts[0].likes).toBe(0);
  });

  it('stores a comment on a post instead of discarding it', async () => {
    const user = userEvent.setup();
    storedPosts.push({
      id: 'p1',
      title: 'Paddy sowing',
      content: 'Sowed paddy on 4 acres.',
      category: 'success',
      tags: [],
      createdAt: '2026-12-10T05:00:00.000Z',
      likes: 0,
      views: 0,
    });

    render(<FarmerCollaborationHub />);

    await user.click(screen.getByRole('button', { name: /show comments/i }));
    await user.type(screen.getByLabelText(/write a comment/i), 'Which variety?');
    await user.click(screen.getByRole('button', { name: /add comment/i }));

    expect(storedComments).toHaveLength(1);
    expect(storedComments[0]).toMatchObject({ postId: 'p1', content: 'Which variety?' });
    expect(screen.getByText('Which variety?')).toBeInTheDocument();
  });
});
