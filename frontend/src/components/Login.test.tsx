import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Login from './Login';

const { mockNavigate, mockLogin, mockSignUp, mockAuthState } = vi.hoisted(() => {
  const navigate = vi.fn();
  const login = vi.fn();
  const signUp = vi.fn();
  const state = {
    user: null as { name: string; email: string } | null,
    login,
    signUp,
  };

  return {
    mockNavigate: navigate,
    mockLogin: login,
    mockSignUp: signUp,
    mockAuthState: state,
  };
});

vi.mock('./SoftBackdrop', () => ({
  default: () => <div data-testid="soft-backdrop" />,
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Login component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuthState.user = null;
  });

  it('submits login form in login mode', () => {
    render(<Login />);

    fireEvent.change(screen.getByPlaceholderText('Email id'), {
      target: { value: 'sam@test.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('Password'), {
      target: { value: 'secret123' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(mockLogin).toHaveBeenCalledWith({
      name: '',
      email: 'sam@test.com',
      password: 'secret123',
    });
  });

  it('switches to register mode and submits signup', () => {
    render(<Login />);

    fireEvent.click(screen.getByText('click here'));

    fireEvent.change(screen.getByPlaceholderText('Name'), {
      target: { value: 'Priya' },
    });
    fireEvent.change(screen.getByPlaceholderText('Email id'), {
      target: { value: 'priya@test.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('Password'), {
      target: { value: 'strong-pass' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(mockSignUp).toHaveBeenCalledWith({
      name: 'Priya',
      email: 'priya@test.com',
      password: 'strong-pass',
    });
  });

  it('redirects to home if user already exists', async () => {
    mockAuthState.user = { name: 'Jane', email: 'jane@test.com' };

    render(<Login />);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });
});
