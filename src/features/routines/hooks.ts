import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import { addDays, getAppDay } from '../../domain/day';
import { dayMetTarget, isHabitScheduledOn, type Habit, type HabitLog } from '../../domain/streak';
import { showToast } from '../../components/ui/Toast';
import {
  addHabit,
  addReason,
  clearHabitLog,
  editHabit,
  getHabitLogs,
  getHabits,
  getReasons,
  saveHabitLog,
} from './api';

export const HABITS_KEY = ['habits'] as const;
export const REASONS_KEY = ['reasons'] as const;
export const logsKey = (start: string, end: string) => ['habit-logs', start, end] as const;

export function useDefaultLogRange() {
  const today = getAppDay();
  // Fetch last 180 days so streak, 12-week heatmap, calendar, and 30-day stats have full history
  const start = addDays(today, -180);
  return { today, start, end: today };
}

export function useHabits() {
  return useQuery({
    queryKey: HABITS_KEY,
    queryFn: getHabits,
  });
}

export function useHabitLogs(start?: string, end?: string) {
  const def = useDefaultLogRange();
  const s = start ?? def.start;
  const e = end ?? def.end;
  return useQuery({
    queryKey: logsKey(s, e),
    queryFn: () => getHabitLogs(s, e),
  });
}

export function useReasons() {
  return useQuery({
    queryKey: REASONS_KEY,
    queryFn: getReasons,
  });
}

export function useAddHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addHabit,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: HABITS_KEY });
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not add routine.');
    },
  });
}

export function useEditHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Parameters<typeof editHabit>[1] }) =>
      editHabit(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: HABITS_KEY });
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Could not update routine.');
    },
  });
}

export function useAddReason() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, label }: { kind: 'miss' | 'slip'; label: string }) =>
      addReason(kind, label),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: REASONS_KEY });
    },
  });
}

function triggerDailyCelebration() {
  showToast('Daily target complete!', 'success');
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  try {
    confetti({
      particleCount: 55,
      spread: 70,
      origin: { y: 0.65 },
      colors: ['#176B55', '#2A8F70', '#F29F4B', '#FFD37A', '#C65B55'],
    });
  } catch {
    // ignore confetti errors in headless/test environments
  }
}

export function useLogMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (vars: {
      habitId: string;
      day: string;
      status: 'done' | 'missed' | null;
      miss_reason?: string | null;
    }) => {
      if (vars.status === null) {
        await clearHabitLog(vars.habitId, vars.day);
        return null;
      }
      return saveHabitLog(vars.habitId, vars.day, {
        status: vars.status,
        miss_reason: vars.miss_reason ?? null,
      });
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['habit-logs'] });
      const previous = qc.getQueriesData<HabitLog[]>({ queryKey: ['habit-logs'] });
      const habits = qc.getQueryData<Habit[]>(HABITS_KEY) ?? [];
      const today = getAppDay();

      // Check if today transitions from unmet -> met
      const firstLogs = previous[0]?.[1] ?? [];
      const scheduledToday = habits.filter((h) => isHabitScheduledOn(h, today));
      const countDone = (list: HabitLog[]) =>
        scheduledToday.filter((h) =>
          list.some((l) => l.habit_id === h.id && l.log_date === today && l.status === 'done'),
        ).length;
      const wasMet =
        vars.day === today && dayMetTarget(scheduledToday.length, countDone(firstLogs));

      qc.setQueriesData<HabitLog[]>({ queryKey: ['habit-logs'] }, (old) => {
        if (!old) return old;
        const filtered = old.filter(
          (l) => !(l.habit_id === vars.habitId && l.log_date === vars.day),
        );
        if (vars.status === null) return filtered;
        return [
          ...filtered,
          {
            habit_id: vars.habitId,
            log_date: vars.day,
            status: vars.status,
            miss_reason: vars.miss_reason ?? null,
          },
        ];
      });

      if (vars.day === today && vars.status === 'done' && !wasMet) {
        const updatedLogs = qc.getQueriesData<HabitLog[]>({ queryKey: ['habit-logs'] })[0]?.[1] ?? [];
        if (dayMetTarget(scheduledToday.length, countDone(updatedLogs))) {
          triggerDailyCelebration();
        }
      }

      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) {
        for (const [key, data] of context.previous) {
          qc.setQueryData(key, data);
        }
      }
      showToast(err instanceof Error ? err.message : 'Could not save routine status.');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['habit-logs'] });
    },
  });
}
