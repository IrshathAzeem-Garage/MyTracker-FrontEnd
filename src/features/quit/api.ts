import type { QuitHabit } from '../../domain/quit';
import { api } from '../../lib/api';

export const getQuits = () => api<QuitHabit[]>('/quits');

export const addQuit = (body: { name: string; start_date?: string }) =>
  api<{ id: string; name: string; start_date: string }>('/quits', 'POST', body);

export const editQuit = (id: string, body: { name: string; start_date?: string }) =>
  api<void>(`/quits/${id}`, 'PATCH', body);

export const deleteQuit = (id: string) => api<void>(`/quits/${id}`, 'DELETE');

export const recordSlip = (quitId: string, day: string, trigger: string) =>
  api<void>(`/quits/${quitId}/slips/${day}`, 'PUT', { trigger });
