import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const currentUser = {
  name: 'Samrudh',
  role: 'farmer' as string,
  email: 'samrudh@example.com',
  phone: '',
  location: 'Guntur, Andhra Pradesh',
};

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: currentUser }),
}));

vi.mock('@/components/layout/Header', () => ({ Header: () => null }));
vi.mock('@/components/layout/Sidebar', () => ({ Sidebar: () => null }));

const Users = (await import('./Users')).default;

describe('Users page', () => {
  beforeEach(() => {
    currentUser.role = 'farmer';
  });

  it('shows no invented users, roles or activity', () => {
    render(
      <MemoryRouter>
        <Users />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/Rajesh Kumar/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Priya Merchants/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Dr\. Suresh Agro/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Harpreet Singh/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Last active/)).not.toBeInTheDocument();
    expect(screen.queryByText(/rajesh@example.com/)).not.toBeInTheDocument();
  });

  it('shows the signed-in account and says which details are missing', () => {
    render(
      <MemoryRouter>
        <Users />
      </MemoryRouter>,
    );

    expect(screen.getByText('Samrudh')).toBeInTheDocument();
    expect(screen.getByText('samrudh@example.com')).toBeInTheDocument();
    expect(screen.getByText('Guntur, Andhra Pradesh')).toBeInTheDocument();
    expect(screen.getByText('Not recorded on this account')).toBeInTheDocument();
  });

  it('sends a farmer to no user list, and offers the real one to an admin', () => {
    const { unmount } = render(
      <MemoryRouter>
        <Users />
      </MemoryRouter>,
    );
    expect(screen.getByText(/only an administrator can see other accounts/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /open the user directory/i })).not.toBeInTheDocument();
    unmount();

    currentUser.role = 'admin';
    render(
      <MemoryRouter>
        <Users />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: /open the user directory/i })).toHaveAttribute(
      'href',
      '/admin/users',
    );
  });
});
