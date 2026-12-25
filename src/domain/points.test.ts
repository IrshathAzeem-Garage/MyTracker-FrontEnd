import { describe, expect, it } from 'vitest';
import {
  computeBestCheckinStreak,
  computeCheckinStreak,
  computeLevel,
  computePoints,
  computeQuitPoints,
  computeTodayPointsBreakdown,
} from './points';
import type { DaySummary } from './streak';

describe('domain/points', () => {
  it('computes level thresholds L1-L7', () => {
    expect(computeLevel(0).level).toBe(1);
    expect(computeLevel(499).level).toBe(1);
    expect(computeLevel(500).level).toBe(2);
    expect(computeLevel(1500).level).toBe(3);
    expect(computeLevel(3000).level).toBe(4);
    expect(computeLevel(5000).level).toBe(5);
    expect(computeLevel(8000).level).toBe(6);
    expect(computeLevel(12000).level).toBe(7);
  });

  it('computes check-in daily points and 7-day streak bonus', () => {
    const checkins = [
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
    ];
    expect(computeCheckinStreak(checkins, '2026-12-07')).toBe(7);
    const pts = computePoints({
      checkins,
      logs: [],
      dayMap: {},
      goals: [],
      quits: [],
      today: '2026-12-07',
    });
    // 7 * 5 + 30 = 65
    expect(pts).toBe(65);
  });

  it('caps milestones at 10 per goal and awards completion + on-time bonuses', () => {
    const milestones = Array.from({ length: 12 }, (_, i) => ({
      id: `m${i}`,
      goal_id: 'g1',
      title: `Step ${i}`,
      done_on: '2026-12-10',
    }));
    const pts = computePoints({
      checkins: [],
      logs: [],
      dayMap: {},
      goals: [
        {
          id: 'g1',
          name: 'Big Goal',
          start_date: '2026-12-01',
          target_date: '2026-12-20',
          milestones,
        },
      ],
      quits: [],
      today: '2026-12-15',
    });
    // 10 * 50 (capped) + 200 (completed >= 3) + 100 (on or before target_date) = 800
    expect(pts).toBe(800);
  });

  it('awards perfect day bonus on top of day met and routine streak bonuses', () => {
    const dayMap: Record<string, DaySummary> = {};
    for (let i = 1; i <= 7; i += 1) {
      const d = `2026-12-0${i}`;
      dayMap[d] = { date: d, scheduled: 1, done: 1, missed: 0, status: 'met' };
    }
    const logs = Object.keys(dayMap).map((d) => ({
      habit_id: 'h1',
      log_date: d,
      status: 'done' as const,
      miss_reason: null,
    }));
    const pts = computePoints({
      checkins: [],
      logs,
      dayMap,
      goals: [],
      quits: [],
      today: '2026-12-07',
    });
    // 7*10 (done) + 7*20 (met) + 7*10 (perfect) + 50 (7-day streak) = 70 + 140 + 70 + 50 = 330
    expect(pts).toBe(330);
  });

  it('computes quit clean days and clean run bonuses with slips', () => {
    // Start Dec 1, slip Dec 9 -> 8 clean days before slip (8*5 + 50 = 90)
    // Slip day Dec 9 earns 0. New run starts Dec 10 -> Dec 17 = 7 clean days (7*5 + 50 = 85)
    const pts = computeQuitPoints(
      [
        {
          id: 'q1',
          name: 'No sugar',
          start_date: '2026-12-01',
          slips: [{ quit_id: 'q1', slip_date: '2026-12-09', trigger: 'Stress' }],
        },
      ],
      '2026-12-17',
    );
    expect(pts).toBe(175);
  });

  it('builds today points breakdown', () => {
    const { rows, earnedToday } = computeTodayPointsBreakdown({
      checkins: ['2026-12-24'],
      checkinStreak: 3,
      doneToday: 2,
      scheduledToday: 2,
      goals: [],
      quits: [],
      today: '2026-12-24',
    });
    // 5 (checkin) + 20 (2 routines) + 20 (day met) + 10 (perfect) = 55
    expect(earnedToday).toBe(55);
    expect(rows.length).toBe(6);
  });

  it('computes current and best login streak from checkins', () => {
    const checkins = [
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-10',
      '2026-12-11',
    ];
    expect(computeCheckinStreak(checkins, '2026-12-11')).toBe(2);
    expect(computeCheckinStreak(checkins, '2026-12-12')).toBe(2);
    expect(computeCheckinStreak(checkins, '2026-12-13')).toBe(0);
    expect(computeBestCheckinStreak(checkins, '2026-12-11')).toBe(4);
  });
});
