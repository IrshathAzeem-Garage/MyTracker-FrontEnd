import { describe, expect, it } from 'vitest';
import { computeGoalProgress, type Goal } from './goals';

const makeGoal = (overrides: Partial<Goal> = {}): Goal => ({
  id: 'g1',
  name: 'Goal',
  start_date: '2026-12-01',
  target_date: '2026-12-21',
  milestones: [
    { id: 'm1', goal_id: 'g1', title: 'Step 1', done_on: '2026-12-05' },
    { id: 'm2', goal_id: 'g1', title: 'Step 2', done_on: null },
  ],
  ...overrides,
});

describe('domain/goals', () => {
  it('computes Behind vs On track vs Overdue vs Done for dated goals', () => {
    // 10 days elapsed out of 20 -> expected 50%; 1/2 = 50% -> On track
    expect(computeGoalProgress(makeGoal(), '2026-12-11').status).toBe('On track');
    // 15 days elapsed out of 20 -> expected 75%; 50% < 75% -> Behind
    expect(computeGoalProgress(makeGoal(), '2026-12-16').status).toBe('Behind');
    // Past target_date -> Overdue
    expect(computeGoalProgress(makeGoal(), '2026-12-22').status).toBe('Overdue');
    // All done -> Done even if past due
    const doneGoal = makeGoal({
      milestones: [
        { id: 'm1', goal_id: 'g1', title: 'Step 1', done_on: '2026-12-05' },
        { id: 'm2', goal_id: 'g1', title: 'Step 2', done_on: '2026-12-22' },
      ],
    });
    expect(computeGoalProgress(doneGoal, '2026-12-22').status).toBe('Done');
  });

  it('computes Open goal and daysSinceLast for undated goals', () => {
    const g = makeGoal({ target_date: null });
    const p = computeGoalProgress(g, '2026-12-15');
    expect(p.status).toBe('Open goal');
    expect(p.daysSinceLast).toBe(10); // since 2026-12-05
  });
});
