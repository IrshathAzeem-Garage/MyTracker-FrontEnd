import { api } from '../../lib/api';

export const getCheckins = () => api<string[]>('/checkins');

export const recordCheckin = () => api<{ day: string }>('/checkins', 'POST');
