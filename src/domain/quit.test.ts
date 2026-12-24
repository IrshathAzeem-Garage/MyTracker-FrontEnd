import { describe, expect, it } from 'vitest';
import { computeQuitStats, nextQuitMilestone } from './quit';

describe('domain/quit', () => {
  it('computes daysClean, bestRun, and milestones', () => {
    const stats = computeQuitStats(
      {
        id: 'q1',
        name: 'No sugar',
        start_date: '2026-12-01',
        slips: [{ quit_id: 'q1', slip_date: '2026-12-10', trigger: 'Stress' }],
      },
      '2026-12-15',
    );
    expect(stats.daysClean).toBe(5);
    expect(stats.bestRun).toBe(9);
    expect(stats.nextMilestone).toBe(7);
    expect(stats.daysToNext).toBe(2);
  });

  it('advances quit milestones past 180 by +90', () => {
    expect(nextQuitMilestone(180)).toBe(270);
    expect(nextQuitMilestone(270)).toBe(360);
  });
});
