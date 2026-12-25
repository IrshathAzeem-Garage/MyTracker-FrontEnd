import { describe, expect, it } from 'vitest';
import {
  buildHonorMedals,
  buildMonthSeals,
  computeComebackInfo,
  computeRankInfo,
  countGoldDays,
  getDaySeal,
  getUpNextMedals,
} from './honor';
import { computeStreakAndHistory, type Habit, type HabitLog } from './streak';
import type { Goal } from './goals';
import type { QuitHabit } from './quit';

describe('domain/honor', () => {
  it('computes rank tiers and progress by total gold days', () => {
    expect(computeRankInfo(0).currentRank.name).toBe('Rookie');
    expect(computeRankInfo(6).currentRank.name).toBe('Rookie');
    expect(computeRankInfo(7).currentRank.name).toBe('Focused');
    expect(computeRankInfo(22)).toMatchObject({
      currentRank: { name: 'Focused', minGoldDays: 7 },
      nextRank: { name: 'Disciplined', minGoldDays: 30 },
      daysToNext: 8,
    });
    expect(computeRankInfo(180)).toMatchObject({
      currentRank: { name: 'Locked In', minGoldDays: 180 },
      nextRank: null,
      daysToNext: 0,
      progressPct: 100,
    });
    // Saved rank never goes down even if gold days drop
    expect(
      computeRankInfo(12, [{ medal_id: 'rank-disciplined', earned_on: '2026-12-10' }]).currentRank
        .name,
    ).toBe('Disciplined');
  });

  it('assigns gold, silver, bronze, missed, frozen, and plain seals accurately', () => {
    const today = '2026-12-06';
    const slipDays = new Set(['2026-12-02']);

    expect(
      getDaySeal(
        '2026-12-01',
        today,
        { date: '2026-12-01', scheduled: 5, done: 5, missed: 0, status: 'met' },
        slipDays,
      ),
    ).toBe('gold');

    expect(
      getDaySeal(
        '2026-12-02',
        today,
        { date: '2026-12-02', scheduled: 5, done: 5, missed: 0, status: 'met' },
        slipDays,
      ),
    ).toBe('silver');

    expect(
      getDaySeal(
        '2026-12-03',
        today,
        { date: '2026-12-03', scheduled: 5, done: 4, missed: 1, status: 'met' },
        slipDays,
      ),
    ).toBe('bronze');

    expect(
      getDaySeal(
        '2026-12-04',
        today,
        { date: '2026-12-04', scheduled: 5, done: 2, missed: 3, status: 'missed' },
        slipDays,
      ),
    ).toBe('missed');

    expect(
      getDaySeal(
        '2026-12-05',
        today,
        { date: '2026-12-05', scheduled: 5, done: 0, missed: 0, status: 'frozen' },
        slipDays,
      ),
    ).toBe('frozen');

    // Today is never missed while still open
    expect(
      getDaySeal(
        '2026-12-06',
        today,
        { date: '2026-12-06', scheduled: 5, done: 1, missed: 0, status: 'open' },
        slipDays,
      ),
    ).toBe('plain');

    // Future day stays plain
    expect(getDaySeal('2026-12-07', today, undefined, slipDays)).toBe('plain');
  });

  it('detects comeback seal and builds monthly seal calendar', () => {
    const dayMap = {
      '2026-12-01': { date: '2026-12-01', scheduled: 2, done: 0, missed: 2, status: 'missed' as const },
      '2026-12-02': { date: '2026-12-02', scheduled: 2, done: 2, missed: 0, status: 'met' as const },
      '2026-12-03': { date: '2026-12-03', scheduled: 2, done: 0, missed: 2, status: 'missed' as const },
      '2026-12-04': { date: '2026-12-04', scheduled: 2, done: 0, missed: 0, status: 'open' as const },
    };
    const info = computeComebackInfo(dayMap, '2026-12-04', new Set());
    expect(info).toEqual({ count: 1, earnedToday: false, readyToday: true });

    const monthSeals = buildMonthSeals(2026, 11, '2026-12-04', dayMap, new Set());
    expect(monthSeals).toHaveLength(31);
    expect(monthSeals[1]!.seal).toBe('gold');
    expect(countGoldDays(dayMap, '2026-12-04', new Set(), '2026-12')).toBe(1);
  });

  it('persists previously earned medals even if streak resets and computes Up Next', () => {
    const habits: Habit[] = [
      {
        id: 'h1',
        name: 'Read',
        weekdays: [1, 2, 3, 4, 5, 6, 7],
        start_date: '2026-12-01',
        archived_on: null,
        icon: 'book',
        time_of_day: 'night',
      },
    ];
    const logs: HabitLog[] = [
      { habit_id: 'h1', log_date: '2026-12-10', status: 'done', miss_reason: null },
    ];
    const streakResult = computeStreakAndHistory(habits, logs, '2026-12-10');
    const goals: Goal[] = [
      {
        id: 'g1',
        name: 'Ship app',
        start_date: '2026-12-01',
        target_date: '2026-12-31',
        milestones: [
          { id: 'm1', goal_id: 'g1', title: 'Step 1', done_on: '2026-12-05' },
          { id: 'm2', goal_id: 'g1', title: 'Step 2', done_on: '2026-12-06' },
          { id: 'm3', goal_id: 'g1', title: 'Step 3', done_on: null },
        ],
      },
    ];
    const quits: QuitHabit[] = [
      { id: 'q1', name: 'No sugar', start_date: '2026-12-05', slips: [] },
    ];

    const medals = buildHonorMedals({
      streakResult,
      goals,
      quits,
      today: '2026-12-10',
      savedMedals: [{ medal_id: 'discipline-7', earned_on: '2026-12-07' }],
    });

    const firstWeek = medals.find((m) => m.id === 'discipline-7');
    expect(firstWeek?.earned).toBe(true);
    expect(firstWeek?.earnedOn).toBe('2026-12-07');

    const starter = medals.find((m) => m.id === 'achiever-25');
    expect(starter?.earned).toBe(true);

    const upNext = getUpNextMedals(medals, 3);
    expect(upNext).toHaveLength(3);
    expect(upNext[0]!.id).toBe('freedom-7');
  });
});
