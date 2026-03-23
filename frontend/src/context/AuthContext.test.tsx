import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext';

const { mockApi, mockToast } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
  },
  mockToast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('../configs/api', () => ({
  default: mockApi,
}));

vi.mock('react-hot-toast', () => ({
  default: mockToast,
}));

function Consumer() {
  const { user, isLoggedIn, login, logout } = useAuth();

  return (
    <div>
      <p data-testid="logged-in">{isLoggedIn ? 'yes' : 'no'}</p>
      <p data-testid="username">{user?.name ?? 'none'}</p>
      <button onClick={() => void login({ email: 'sam@test.com', password: 'secret123' })}>
        do-login
      </button>
      <button onClick={() => void logout()}>do-logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('hydrates user from /api/auth/verify on mount', async () => {
    mockApi.get.mockResolvedValueOnce({
      data: { user: { name: 'Jane', email: 'jane@test.com' } },
    });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('logged-in')).toHaveTextContent('yes');
    });

    expect(mockApi.get).toHaveBeenCalledWith('/api/auth/verify');
    expect(screen.getByTestId('username')).toHaveTextContent('Jane');
  });

  it('login updates state and shows success toast', async () => {
    mockApi.get.mockResolvedValueOnce({ data: {} });
    mockApi.post.mockResolvedValueOnce({
      data: {
        message: 'User logged in successfully',
        user: { name: 'Sam', email: 'sam@test.com' },
      },
    });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    );

    fireEvent.click(screen.getByText('do-login'));

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith('/api/auth/login', {
        email: 'sam@test.com',
        password: 'secret123',
      });
    });

    await waitFor(() => {
      expect(screen.getByTestId('logged-in')).toHaveTextContent('yes');
    });

    expect(mockToast.success).toHaveBeenCalledWith('User logged in successfully');
  });

  it('logout clears auth state and calls logout endpoint', async () => {
    mockApi.get.mockResolvedValueOnce({
      data: { user: { name: 'Jane', email: 'jane@test.com' } },
    });
    mockApi.post.mockResolvedValueOnce({ data: { message: 'User logged out successfully' } });

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('logged-in')).toHaveTextContent('yes');
    });

    fireEvent.click(screen.getByText('do-logout'));

    await waitFor(() => {
      expect(mockApi.post).toHaveBeenCalledWith('/api/auth/logout');
      expect(screen.getByTestId('logged-in')).toHaveTextContent('no');
    });
  });
});
