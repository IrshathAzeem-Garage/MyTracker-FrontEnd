import { addDays } from '../../domain/day';
import type { Habit, HabitLog, RoutineIcon, TimeOfDay } from '../../domain/streak';
import { api } from '../../lib/api';

export interface CustomReason {
  id: string;
  kind: 'miss' | 'slip';
  label: string;
}

export const getHabits = () => api<Habit[]>('/habits');

export const addHabit = (body: {
  name: string;
  weekdays: number[];
  icon: RoutineIcon;
  time_of_day: TimeOfDay;
}) => api<Habit>('/habits', 'POST', body);

export const editHabit = (
  id: string,
  body: {
    name?: string;
    weekdays?: number[];
    icon?: RoutineIcon;
    time_of_day?: TimeOfDay;
    archived?: boolean;
  },
) => api<Habit>(`/habits/${id}`, 'PATCH', body);

/** Fetches habit logs in pages of at most 366 days per API call. */
export async function getHabitLogs(start: string, end: string): Promise<HabitLog[]> {
  if (start > end) return [];
  const results: HabitLog[] = [];
  let cursor = start;
  while (cursor <= end) {
    const pageEndCandidate = addDays(cursor, 365);
    const pageEnd = pageEndCandidate < end ? pageEndCandidate : end;
    const chunk = await api<HabitLog[]>(
      `/habit-logs?start=${encodeURIComponent(cursor)}&end=${encodeURIComponent(pageEnd)}`,
    );
    results.push(...chunk);
    if (pageEnd >= end) break;
    cursor = addDays(pageEnd, 1);
  }
  return results;
}

export const saveHabitLog = (
  habitId: string,
  day: string,
  body: { status: 'done' | 'missed'; miss_reason?: string | null },
) => api<HabitLog>(`/habits/${habitId}/logs/${day}`, 'PUT', body);

export const clearHabitLog = (habitId: string, day: string) =>
  api<void>(`/habits/${habitId}/logs/${day}`, 'DELETE');

export const getReasons = () => api<CustomReason[]>('/reasons');

export const addReason = (kind: 'miss' | 'slip', label: string) =>
  api<void>('/reasons', 'POST', { kind, label });
