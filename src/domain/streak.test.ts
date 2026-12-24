import { describe, expect, it } from 'vitest';
import {
  computeStreakAndHistory,
  dayMetTarget,
  getHeatmapLevel,
  isHabitScheduledOn,
  type Habit,
  type HabitLog,
} from './streak';

const baseHabit = (overrides: Partial<Habit> = {}): Habit => ({
  id: 'h1',
  name: 'Read',
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  start_date: '2026-11-25',
  archived_on: null,
  icon: 'book',
  time_of_day: 'anytime',
  ...overrides,
});

describe('domain/streak', () => {
  it('checks scheduled routines with weekday, start_date, and archived_on', () => {
    const h = baseHabit({
      weekdays: [1, 4], // Mon, Thu
      start_date: '2026-12-10',
      archived_on: '2026-12-24',
    });
    expect(isHabitScheduledOn(h, '2026-12-07')).toBe(false); // before start
    expect(isHabitScheduledOn(h, '2026-12-10')).toBe(true); // Thu
    expect(isHabitScheduledOn(h, '2026-12-11')).toBe(false); // Fri
    expect(isHabitScheduledOn(h, '2026-12-24')).toBe(false); // archived_on is exclusive
  });

  it('requires ceil(80%) of scheduled routines to meet day', () => {
    expect(dayMetTarget(0, 0)).toBe(false);
    expect(dayMetTarget(5, 3)).toBe(false);
    expect(dayMetTarget(5, 4)).toBe(true); // ceil(4) = 4
    expect(dayMetTarget(6, 4)).toBe(false); // ceil(4.8) = 5
    expect(dayMetTarget(6, 5)).toBe(true);
  });

  it('applies up to 2 freezes per calendar month and resets on month change without carryover', () => {
    const habits = [baseHabit({ start_date: '2026-11-28' })];
    // Nov 28, 29 met -> streak 2. Nov 30 missed -> freeze 1 in Nov (streak stays 2).
    // Dec 1 met -> streak 3.
    // Dec 2 missed -> freeze 1 in Dec (streak stays 3).
    // Dec 3 missed -> freeze 2 in Dec (streak stays 3).
    // Dec 4 met -> streak 4.
    // Dec 5 (today) open -> streak stays 4!
    const logs: HabitLog[] = [
      { habit_id: 'h1', log_date: '2026-11-28', status: 'done', miss_reason: null },
      { habit_id: 'h1', log_date: '2026-11-29', status: 'done', miss_reason: null },
      { habit_id: 'h1', log_date: '2026-12-01', status: 'done', miss_reason: null },
      { habit_id: 'h1', log_date: '2026-12-04', status: 'done', miss_reason: null },
    ];
    const res = computeStreakAndHistory(habits, logs, '2026-12-05');
    expect(res.streak).toBe(4);
    expect(res.freezesLeftThisMonth).toBe(0);
    expect(res.dayMap['2026-11-30']?.status).toBe('frozen');
    expect(res.dayMap['2026-12-02']?.status).toBe('frozen');
    expect(res.dayMap['2026-12-03']?.status).toBe('frozen');
    expect(res.dayMap['2026-12-05']?.status).toBe('open');
  });

  it('breaks streak after 2 freezes are exhausted in the same month', () => {
    const habits = [baseHabit({ start_date: '2026-12-01' })];
    const logs: HabitLog[] = [
      { habit_id: 'h1', log_date: '2026-12-01', status: 'done', miss_reason: null },
      // Dec 2, 3 frozen; Dec 4 missed (breaks streak to 0); Dec 5 met -> streak 1
      { habit_id: 'h1', log_date: '2026-12-05', status: 'done', miss_reason: null },
    ];
    const res = computeStreakAndHistory(habits, logs, '2026-12-06');
    expect(res.streak).toBe(1);
    expect(res.dayMap['2026-12-04']?.status).toBe('missed');
  });

  it('does not break or add to streak on a day with 0 scheduled routines', () => {
    // Only weekdays Mon-Sat (1..6), Sunday (2026-12-06) has 0 scheduled
    const habits = [baseHabit({ weekdays: [1, 2, 3, 4, 5, 6], start_date: '2026-12-05' })];
    const logs: HabitLog[] = [
      { habit_id: 'h1', log_date: '2026-12-05', status: 'done', miss_reason: null },
      { habit_id: 'h1', log_date: '2026-12-07', status: 'done', miss_reason: null },
    ];
    const res = computeStreakAndHistory(habits, logs, '2026-12-07');
    expect(res.streak).toBe(2);
    expect(res.dayMap['2026-12-06']?.status).toBe('none');
  });

  it('computes heatmap levels accurately', () => {
    expect(getHeatmapLevel(5, 0)).toBe(0);
    expect(getHeatmapLevel(5, 3)).toBe(1); // 60% < 80%
    expect(getHeatmapLevel(5, 4)).toBe(2); // 80%
    expect(getHeatmapLevel(5, 5)).toBe(3); // 100%
  });
});
