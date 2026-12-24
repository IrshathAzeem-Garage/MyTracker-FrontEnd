import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ME_QUERY_KEY } from '../auth/hooks';
import { updateDisplayName } from './api';

export function useUpdateDisplayName() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (displayName: string) => updateDisplayName(displayName.trim()),
    onSuccess: (updatedUser) => {
      qc.setQueryData(ME_QUERY_KEY, updatedUser);
    },
  });
}
