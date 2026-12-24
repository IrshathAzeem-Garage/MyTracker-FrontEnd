import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { showToast } from '../../components/ui/Toast';
import { addQuit, deleteQuit, editQuit, getQuits, recordSlip } from './api';

export const QUITS_KEY = ['quits'] as const;

export function useQuits() {
  return useQuery({
    queryKey: QUITS_KEY,
    queryFn: getQuits,
  });
}

export function useAddQuit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addQuit,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUITS_KEY });
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not add habit.');
    },
  });
}

export function useEditQuit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: { name: string; start_date?: string } }) =>
      editQuit(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUITS_KEY });
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not update habit.');
    },
  });
}

export function useDeleteQuit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteQuit,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUITS_KEY });
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not delete habit.');
    },
  });
}

export function useRecordSlip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ quitId, day, trigger }: { quitId: string; day: string; trigger: string }) =>
      recordSlip(quitId, day, trigger),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUITS_KEY });
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not record slip.');
    },
  });
}
