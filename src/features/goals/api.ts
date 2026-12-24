import type { Goal, Milestone } from '../../domain/goals';
import { api } from '../../lib/api';

export const getGoals = () => api<Goal[]>('/goals');

export const addGoal = (body: {
  name: string;
  target_date: string | null;
  milestones: string[];
}) => api<{ id: string }>('/goals', 'POST', body);

export const editGoal = (
  id: string,
  body: { name: string; target_date: string | null },
) => api<void>(`/goals/${id}`, 'PATCH', body);

export const deleteGoal = (id: string) => api<void>(`/goals/${id}`, 'DELETE');

export const addMilestone = (goalId: string, title: string) =>
  api<Milestone>(`/goals/${goalId}/milestones`, 'POST', { title });

export const toggleMilestone = (milestoneId: string, done: boolean) =>
  api<void>(`/milestones/${milestoneId}`, 'PATCH', { done });

export const deleteMilestone = (milestoneId: string) =>
  api<void>(`/milestones/${milestoneId}`, 'DELETE');
