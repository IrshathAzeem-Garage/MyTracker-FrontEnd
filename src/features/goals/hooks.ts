import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getAppDay } from '../../domain/day';
import type { Goal } from '../../domain/goals';
import { showToast } from '../../components/ui/Toast';
import {
  addGoal,
  addMilestone,
  deleteGoal,
  deleteMilestone,
  editGoal,
  getGoals,
  toggleMilestone,
} from './api';

export const GOALS_KEY = ['goals'] as const;

export function useGoals() {
  return useQuery({
    queryKey: GOALS_KEY,
    queryFn: getGoals,
  });
}

export function useAddGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addGoal,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: GOALS_KEY });
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not add goal.');
    },
  });
}

export function useEditGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: { name: string; target_date: string | null } }) =>
      editGoal(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: GOALS_KEY });
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not update goal.');
    },
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteGoal,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: GOALS_KEY });
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not delete goal.');
    },
  });
}

export function useAddMilestone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ goalId, title }: { goalId: string; title: string }) =>
      addMilestone(goalId, title),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: GOALS_KEY });
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not add sub task.');
    },
  });
}

export function useToggleMilestone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ milestoneId, done }: { milestoneId: string; done: boolean }) =>
      toggleMilestone(milestoneId, done),
    onMutate: async ({ milestoneId, done }) => {
      await qc.cancelQueries({ queryKey: GOALS_KEY });
      const previous = qc.getQueryData<Goal[]>(GOALS_KEY);
      const today = getAppDay();
      qc.setQueryData<Goal[]>(GOALS_KEY, (old) =>
        old?.map((g) => ({
          ...g,
          milestones: g.milestones.map((m) =>
            m.id === milestoneId ? { ...m, done_on: done ? today : null } : m,
          ),
        })),
      );
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) {
        qc.setQueryData(GOALS_KEY, context.previous);
      }
      showToast(err instanceof Error ? err.message : 'Could not update sub task.');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: GOALS_KEY });
    },
  });
}

export function useDeleteMilestone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMilestone,
    onMutate: async (milestoneId) => {
      await qc.cancelQueries({ queryKey: GOALS_KEY });
      const previous = qc.getQueryData<Goal[]>(GOALS_KEY);
      qc.setQueryData<Goal[]>(GOALS_KEY, (old) =>
        old?.map((g) => ({
          ...g,
          milestones: g.milestones.filter((m) => m.id !== milestoneId),
        })),
      );
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) {
        qc.setQueryData(GOALS_KEY, context.previous);
      }
      showToast(err instanceof Error ? err.message : 'Could not remove sub task.');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: GOALS_KEY });
    },
  });
}
