import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser, login, logout, type User } from './api';

export const ME_QUERY_KEY = ['me'] as const;

export function useCurrentUser() {
  return useQuery<User | null>({
    queryKey: ME_QUERY_KEY,
    queryFn: getCurrentUser,
    retry: false,
    staleTime: 60_000,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      await login(email.trim().toLowerCase(), password);
      const user = await getCurrentUser();
      if (!user) throw new Error('Unable to load your profile. Try again.');
      return user;
    },
    onSuccess: (user) => {
      qc.setQueryData(ME_QUERY_KEY, user);
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return () => {
    logout();
    qc.clear();
    navigate('/login', { replace: true });
  };
}
