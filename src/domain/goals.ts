import { diffDays } from './day';

export interface Milestone {
  id: string;
  goal_id: string;
  title: string;
  done_on: string | null;
}

export interface Goal {
  id: string;
  name: string;
  start_date: string;
  target_date: string | null;
  milestones: Milestone[];
}

export type GoalStatus = 'Done' | 'Overdue' | 'Behind' | 'On track' | 'Open goal';

export interface GoalProgress {
  pct: number;
  doneCount: number;
  totalCount: number;
  expectedPct: number | null;
  status: GoalStatus;
  daysSinceLast: number | null;
}

export function computeGoalProgress(goal: Goal, today: string): GoalProgress {
  const totalCount = goal.milestones.length;
  const doneMilestones = goal.milestones.filter((m) => m.done_on !== null);
  const doneCount = doneMilestones.length;
  const pct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  if (goal.target_date) {
    const totalDays = diffDays(goal.start_date, goal.target_date);
    const elapsedDays = diffDays(goal.start_date, today);
    const expectedPct =
      totalDays <= 0
        ? 100
        : Math.max(0, Math.min(100, Math.round((elapsedDays / totalDays) * 100)));

    let status: GoalStatus;
    if (pct === 100) status = 'Done';
    else if (today > goal.target_date) status = 'Overdue';
    else if (pct < expectedPct) status = 'Behind';
    else status = 'On track';

    return { pct, doneCount, totalCount, expectedPct, status, daysSinceLast: null };
  }

  // Undated goal
  const status: GoalStatus = pct === 100 ? 'Done' : 'Open goal';
  let latestDone = goal.start_date;
  for (const m of doneMilestones) {
    if (m.done_on && m.done_on > latestDone) latestDone = m.done_on;
  }
  const daysSinceLast = Math.max(0, diffDays(latestDone, today));

  return { pct, doneCount, totalCount, expectedPct: null, status, daysSinceLast };
}
