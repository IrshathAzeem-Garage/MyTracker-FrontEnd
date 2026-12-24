import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthGuard } from './AuthGuard';

vi.mock('../lib/api', () => ({
  api: vi.fn(),
  ApiError: class ApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  },
  token: { get: vi.fn(), set: vi.fn(), clear: vi.fn() },
  onUnauthorized: vi.fn(() => () => {}),
}));

import * as authApi from '../features/auth/api';

function renderWithRouter(initialEntry = '/dashboard') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/login" element={<div>Login Screen</div>} />
          <Route element={<AuthGuard />}>
            <Route path="/dashboard" element={<div>Protected Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AuthGuard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('waits for getCurrentUser and redirects unauthenticated user to /login', async () => {
    vi.spyOn(authApi, 'getCurrentUser').mockResolvedValue(null);
    renderWithRouter();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Login Screen')).toBeInTheDocument();
    });
  });

  it('shows DisplayNamePage when display_name is empty', async () => {
    vi.spyOn(authApi, 'getCurrentUser').mockResolvedValue({
      id: 'u1',
      email: 'a@example.com',
      display_name: '',
    });
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText('What should we call you?')).toBeInTheDocument();
    });
  });

  it('renders protected route when user has a display_name', async () => {
    vi.spyOn(authApi, 'getCurrentUser').mockResolvedValue({
      id: 'u1',
      email: 'a@example.com',
      display_name: 'Chief',
    });
    renderWithRouter();
    await waitFor(() => {
      expect(screen.getByText('Protected Dashboard')).toBeInTheDocument();
    });
  });
});
