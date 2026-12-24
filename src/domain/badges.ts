import { computeGoalProgress, type Goal } from './goals';
import { computeQuitStats, type QuitHabit } from './quit';
import type { HabitLog } from './streak';

export interface Badge {
  id: string;
  mark: string;
  name: string;
  earned: boolean;
  hint: string;
}

export function computeBadges(params: {
  streak: number;
  points: number;
  goals: Goal[];
  quits: QuitHabit[];
  logs: HabitLog[];
  today: string;
  pickedQuitId: string | null;
  pickedHabitId: string | null;
}): Badge[] {
  const { streak, points, goals, quits, logs, today, pickedQuitId, pickedHabitId } = params;

  const pickedQuit =
    quits.find((q) => q.id === pickedQuitId) ?? quits[0] ?? null;
  const quitDays = pickedQuit ? computeQuitStats(pickedQuit, today).daysClean : 0;

  const hasCompletedGoal = goals.some(
    (g) => g.milestones.length > 0 && computeGoalProgress(g, today).pct === 100,
  );
  const bestGoalPct = goals.reduce(
    (max, g) => Math.max(max, computeGoalProgress(g, today).pct),
    0,
  );

  const habitDoneCount = pickedHabitId
    ? logs.filter((l) => l.habit_id === pickedHabitId && l.status === 'done').length
    : 0;

  return [
    {
      id: 'first-week',
      mark: '7',
      name: 'First week',
      earned: streak >= 7,
      hint: streak >= 7 ? 'Earned' : `${streak} / 7 days`,
    },
    {
      id: 'one-month',
      mark: '30',
      name: 'One month',
      earned: streak >= 30,
      hint: streak >= 30 ? 'Earned' : `${streak} / 30 days`,
    },
    {
      id: 'points-club',
      mark: '100',
      name: 'Points club',
      earned: points >= 100,
      hint: points >= 100 ? 'Earned' : `${points} / 100 pts`,
    },
    {
      id: 'sugar-free',
      mark: '5D',
      name: 'Sugar free',
      earned: quitDays >= 5,
      hint: !pickedQuit
        ? 'Pick a quit habit'
        : quitDays >= 5
          ? 'Earned'
          : `${quitDays} / 5 days`,
    },
    {
      id: 'first-goal',
      mark: 'G1',
      name: 'First goal',
      earned: hasCompletedGoal,
      hint: hasCompletedGoal ? 'Earned' : `${bestGoalPct}% there`,
    },
    {
      id: 'fifty-times',
      mark: '50',
      name: '50 times',
      earned: habitDoneCount >= 50,
      hint: !pickedHabitId
        ? 'Pick a routine'
        : habitDoneCount >= 50
          ? 'Earned'
          : `${habitDoneCount} / 50`,
    },
  ];
}
