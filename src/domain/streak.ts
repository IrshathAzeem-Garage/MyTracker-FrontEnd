import { addDays, getWeekday } from './day';

export type RoutineIcon = 'sun' | 'bowl' | 'water' | 'book' | 'dumbbell' | 'moon' | 'check';
export type TimeOfDay = 'morning' | 'day' | 'night' | 'anytime';

export interface Habit {
  id: string;
  name: string;
  weekdays: number[];
  start_date: string;
  archived_on: string | null;
  icon: RoutineIcon;
  time_of_day: TimeOfDay;
}

export interface HabitLog {
  habit_id: string;
  log_date: string;
  status: 'done' | 'missed';
  miss_reason: string | null;
}

export interface DaySummary {
  date: string;
  scheduled: number;
  done: number;
  missed: number;
  status: 'met' | 'missed' | 'frozen' | 'open' | 'none';
}

export interface StreakResult {
  streak: number;
  bestStreak: number;
  freezesLeftThisMonth: number;
  metDaysCount: number;
  dayMap: Record<string, DaySummary>;
}

export function isHabitScheduledOn(habit: Habit, date: string): boolean {
  if (date < habit.start_date) return false;
  if (habit.archived_on && date >= habit.archived_on) return false;
  const wd = getWeekday(date);
  return habit.weekdays.includes(wd);
}

export function dayMetTarget(scheduledCount: number, doneCount: number): boolean {
  if (scheduledCount <= 0) return false;
  return doneCount >= Math.ceil(scheduledCount * 0.8);
}

export function getHeatmapLevel(scheduled: number, done: number): 0 | 1 | 2 | 3 {
  if (scheduled <= 0 || done <= 0) return 0;
  const ratio = done / scheduled;
  if (ratio >= 1) return 3;
  if (ratio >= 0.8) return 2;
  return 1;
}

export function computeStreakAndHistory(
  habits: Habit[],
  logs: HabitLog[],
  today: string,
): StreakResult {
  const dayMap: Record<string, DaySummary> = {};
  const thisMonth = today.slice(0, 7);

  if (habits.length === 0) {
    return { streak: 0, bestStreak: 0, freezesLeftThisMonth: 2, metDaysCount: 0, dayMap };
  }

  let earliest = today;
  for (const h of habits) {
    if (h.start_date < earliest) earliest = h.start_date;
  }

  const logIndex = new Map<string, HabitLog>();
  for (const log of logs) {
    logIndex.set(`${log.habit_id}:${log.log_date}`, log);
  }

  let streak = 0;
  let bestStreak = 0;
  let metDaysCount = 0;
  const freezesUsedByMonth = new Map<string, number>();

  for (let d = earliest; d <= today; d = addDays(d, 1)) {
    const scheduledHabits = habits.filter((h) => isHabitScheduledOn(h, d));
    const scheduled = scheduledHabits.length;

    let done = 0;
    let missed = 0;
    for (const h of scheduledHabits) {
      const l = logIndex.get(`${h.id}:${d}`);
      if (l?.status === 'done') done += 1;
      else if (l?.status === 'missed') missed += 1;
    }

    if (scheduled === 0) {
      dayMap[d] = { date: d, scheduled: 0, done: 0, missed: 0, status: 'none' };
      continue;
    }

    const met = dayMetTarget(scheduled, done);
    if (d === today) {
      if (met) {
        streak += 1;
        if (streak > bestStreak) bestStreak = streak;
        metDaysCount += 1;
        dayMap[d] = { date: d, scheduled, done, missed, status: 'met' };
      } else {
        dayMap[d] = { date: d, scheduled, done, missed, status: 'open' };
      }
      continue;
    }

    // Past day (d < today)
    if (met) {
      streak += 1;
      if (streak > bestStreak) bestStreak = streak;
      metDaysCount += 1;
      dayMap[d] = { date: d, scheduled, done, missed, status: 'met' };
    } else if (streak > 0) {
      const monthKey = d.slice(0, 7);
      const used = freezesUsedByMonth.get(monthKey) ?? 0;
      if (used < 2) {
        freezesUsedByMonth.set(monthKey, used + 1);
        dayMap[d] = { date: d, scheduled, done, missed, status: 'frozen' };
      } else {
        streak = 0;
        dayMap[d] = { date: d, scheduled, done, missed, status: 'missed' };
      }
    } else {
      streak = 0;
      dayMap[d] = { date: d, scheduled, done, missed, status: 'missed' };
    }
  }

  const freezesLeftThisMonth = Math.max(0, 2 - (freezesUsedByMonth.get(thisMonth) ?? 0));
  return { streak, bestStreak, freezesLeftThisMonth, metDaysCount, dayMap };
}
