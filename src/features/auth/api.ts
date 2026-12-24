import { api, ApiError, token } from '../../lib/api';

export interface User {
  id: string;
  email: string;
  display_name: string;
}

export async function login(email: string, password: string): Promise<void> {
  const result = await api<{ token: string }>('/auth/login', 'POST', { email, password });
  token.set(result.token);
}

/** Returns the signed-in user, or null if there is no valid token. */
export async function getCurrentUser(): Promise<User | null> {
  if (!token.get()) return null;
  try {
    return await api<User>('/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export const updateDisplayName = (display_name: string) => api<User>('/me', 'PATCH', { display_name });

export const logout = () => token.clear();
