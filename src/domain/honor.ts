import { addDays, getMonthDays } from './day';
import { computeGoalProgress, type Goal } from './goals';
import { computeQuitStats, type QuitHabit } from './quit';
import { dayMetTarget, type DaySummary, type StreakResult } from './streak';

export type RankName = 'Rookie' | 'Focused' | 'Disciplined' | 'Relentless' | 'Locked In';

export interface RankTier {
  name: RankName;
  minGoldDays: number;
}

export const RANK_TIERS: readonly RankTier[] = [
  { name: 'Rookie', minGoldDays: 0 },
  { name: 'Focused', minGoldDays: 7 },
  { name: 'Disciplined', minGoldDays: 30 },
  { name: 'Relentless', minGoldDays: 90 },
  { name: 'Locked In', minGoldDays: 180 },
];

export function rankMedalId(name: RankName): string {
  return `rank-${name.toLowerCase().replace(/\s+/g, '-')}`;
}

export interface RankInfo {
  currentRank: RankTier;
  nextRank: RankTier | null;
  goldDays: number;
  daysToNext: number;
  progressPct: number;
}

export function computeRankInfo(
  totalGoldDays: number,
  savedMedals: EarnedMedalRecord[] = [],
): RankInfo {
  const safe = Math.max(0, totalGoldDays);
  const savedSet = new Set(savedMedals.map((m) => m.medal_id));

  let calcIdx = 0;
  let savedIdx = 0;
  for (let i = 0; i < RANK_TIERS.length; i += 1) {
    const tier = RANK_TIERS[i]!;
    if (safe >= tier.minGoldDays) calcIdx = i;
    if (savedSet.has(rankMedalId(tier.name))) savedIdx = i;
  }

  const idx = Math.max(calcIdx, savedIdx);
  const currentRank = RANK_TIERS[idx]!;
  const nextRank = idx + 1 < RANK_TIERS.length ? RANK_TIERS[idx + 1]! : null;

  if (!nextRank) {
    return {
      currentRank,
      nextRank: null,
      goldDays: safe,
      daysToNext: 0,
      progressPct: 100,
    };
  }

  const span = nextRank.minGoldDays - currentRank.minGoldDays;
  const progressPct =
    span > 0
      ? Math.max(0, Math.min(100, Math.round(((safe - currentRank.minGoldDays) / span) * 100)))
      : 100;

  return {
    currentRank,
    nextRank,
    goldDays: safe,
    daysToNext: Math.max(0, nextRank.minGoldDays - safe),
    progressPct,
  };
}

export function getRankIdsToSave(
  totalGoldDays: number,
  savedMedals: EarnedMedalRecord[],
): string[] {
  const savedSet = new Set(savedMedals.map((m) => m.medal_id));
  return RANK_TIERS.filter(
    (t) => t.minGoldDays > 0 && totalGoldDays >= t.minGoldDays && !savedSet.has(rankMedalId(t.name)),
  ).map((t) => rankMedalId(t.name));
}

export type DaySeal = 'gold' | 'silver' | 'bronze' | 'missed' | 'frozen' | 'plain';

export function getDaySeal(
  date: string,
  today: string,
  summary: DaySummary | undefined,
  slipDays: Set<string>,
): DaySeal {
  if (date > today) return 'plain';
  if (!summary || summary.scheduled <= 0) return 'plain';
  if (summary.status === 'frozen') return 'frozen';

  const allDone = summary.done >= summary.scheduled;
  if (allDone) {
    return slipDays.has(date) ? 'silver' : 'gold';
  }
  if (dayMetTarget(summary.scheduled, summary.done)) {
    return 'bronze';
  }
  // Today is never "missed" while it is still open
  if (date === today) {
    return 'plain';
  }
  return 'missed';
}

export interface MonthSealDay {
  date: string;
  dayNumber: number;
  seal: DaySeal;
  isToday: boolean;
}

export function buildMonthSeals(
  year: number,
  monthIndex0: number,
  today: string,
  dayMap: Record<string, DaySummary>,
  slipDays: Set<string>,
): MonthSealDay[] {
  return getMonthDays(year, monthIndex0).map((date) => ({
    date,
    dayNumber: Number(date.slice(8, 10)),
    seal: getDaySeal(date, today, dayMap[date], slipDays),
    isToday: date === today,
  }));
}

export function countGoldDays(
  dayMap: Record<string, DaySummary>,
  today: string,
  slipDays: Set<string>,
  monthPrefix?: string,
): number {
  let count = 0;
  for (const [date, summary] of Object.entries(dayMap)) {
    if (monthPrefix && !date.startsWith(monthPrefix)) continue;
    if (getDaySeal(date, today, summary, slipDays) === 'gold') {
      count += 1;
    }
  }
  return count;
}

export interface ComebackInfo {
  count: number;
  earnedToday: boolean;
  readyToday: boolean;
}

export function computeComebackInfo(
  dayMap: Record<string, DaySummary>,
  today: string,
  slipDays: Set<string>,
): ComebackInfo {
  let count = 0;
  let earnedToday = false;
  const dates = Object.keys(dayMap).filter((d) => d <= today).sort();

  for (const d of dates) {
    const seal = getDaySeal(d, today, dayMap[d], slipDays);
    const prevSeal = getDaySeal(addDays(d, -1), today, dayMap[addDays(d, -1)], slipDays);
    const isMet = seal === 'gold' || seal === 'silver' || seal === 'bronze';
    if (isMet && prevSeal === 'missed') {
      count += 1;
      if (d === today) earnedToday = true;
    }
  }

  const yesterdaySeal = getDaySeal(
    addDays(today, -1),
    today,
    dayMap[addDays(today, -1)],
    slipDays,
  );
  const todaySeal = getDaySeal(today, today, dayMap[today], slipDays);
  const readyToday =
    yesterdaySeal === 'missed' &&
    todaySeal === 'plain' &&
    (dayMap[today]?.scheduled ?? 0) > 0;

  return { count, earnedToday, readyToday };
}

export type MedalCategory = 'discipline' | 'achiever' | 'freedom';

export interface EarnedMedalRecord {
  medal_id: string;
  earned_on: string;
}

export interface HonorMedal {
  id: string;
  category: MedalCategory;
  name: string;
  subtitle: string;
  celebrationLine: string;
  earned: boolean;
  liveEarned: boolean;
  earnedOn: string | null;
  progressLabel: string;
  remainingLabel: string;
  progressRatio: number;
}

export function buildHonorMedals(params: {
  streakResult: StreakResult;
  goals: Goal[];
  quits: QuitHabit[];
  today: string;
  savedMedals: EarnedMedalRecord[];
}): HonorMedal[] {
  const { streakResult, goals, quits, today, savedMedals } = params;
  const savedMap = new Map(savedMedals.map((m) => [m.medal_id, m.earned_on]));

  const bestStreak = Math.max(streakResult.streak, streakResult.bestStreak);

  // Goal metrics
  const goalProgresses = goals.map((g) => ({
    goal: g,
    progress: computeGoalProgress(g, today),
  }));
  const bestGoalPct = goalProgresses.reduce(
    (max, item) => Math.max(max, item.progress.pct),
    0,
  );

  const eligibleGoals = goalProgresses.filter((g) => g.goal.milestones.length >= 3);
  const hasFinishedGoal = eligibleGoals.some((g) => g.progress.pct === 100);
  const hasOnTimeGoal = eligibleGoals.some((g) => {
    if (g.progress.pct !== 100 || !g.goal.target_date) return false;
    let latestDone = g.goal.start_date;
    for (const m of g.goal.milestones) {
      if (m.done_on && m.done_on > latestDone) latestDone = m.done_on;
    }
    return latestDone <= g.goal.target_date;
  });

  // Closest eligible goal for Finisher progress display
  let finisherDone = 0;
  let finisherTotal = 3;
  let finisherRatio = 0;
  for (const g of eligibleGoals) {
    const ratio = g.progress.totalCount > 0 ? g.progress.doneCount / g.progress.totalCount : 0;
    if (ratio >= finisherRatio) {
      finisherRatio = ratio;
      finisherDone = g.progress.doneCount;
      finisherTotal = g.progress.totalCount;
    }
  }

  // Quit clean run metrics
  const maxCleanRun = quits.reduce(
    (max, q) => Math.max(max, computeQuitStats(q, today).bestRun),
    0,
  );

  const makeMedal = (
    id: string,
    category: MedalCategory,
    name: string,
    subtitle: string,
    celebrationLine: string,
    liveEarned: boolean,
    progressLabel: string,
    remainingLabel: string,
    progressRatio: number,
  ): HonorMedal => {
    const persistedDate = savedMap.get(id) ?? null;
    const earned = persistedDate !== null || liveEarned;
    return {
      id,
      category,
      name,
      subtitle,
      celebrationLine,
      earned,
      liveEarned,
      earnedOn: persistedDate ?? (liveEarned ? today : null),
      progressLabel,
      remainingLabel,
      progressRatio: earned ? 1 : Math.max(0, Math.min(0.99, progressRatio)),
    };
  };

  const disciplineDefs = [
    {
      id: 'discipline-7',
      target: 7,
      name: 'First Week',
      subtitle: '7 days in a row',
      line: '7 days. You showed up.',
    },
    {
      id: 'discipline-30',
      target: 30,
      name: 'Iron Month',
      subtitle: '30 days in a row',
      line: '30 days of unbroken discipline.',
    },
    {
      id: 'discipline-100',
      target: 100,
      name: 'Centurion',
      subtitle: '100 days in a row',
      line: '100 days. Built into who you are.',
    },
    {
      id: 'discipline-365',
      target: 365,
      name: 'Full Year',
      subtitle: '365 days in a row',
      line: '365 days. A full year locked in.',
    },
  ];

  const freedomDefs = [
    {
      id: 'freedom-7',
      target: 7,
      name: 'Clean Week',
      subtitle: '7 clean days',
      line: 'One full week free.',
    },
    {
      id: 'freedom-30',
      target: 30,
      name: 'Unbroken',
      subtitle: '30 clean days',
      line: '30 clean days in one run.',
    },
    {
      id: 'freedom-90',
      target: 90,
      name: 'Free Season',
      subtitle: '90 clean days',
      line: '90 days of self-control.',
    },
    {
      id: 'freedom-365',
      target: 365,
      name: 'New Person',
      subtitle: '365 clean days',
      line: '365 clean days. A new chapter.',
    },
  ];

  const disciplineMedals = disciplineDefs.map((d) => {
    const capped = Math.min(bestStreak, d.target);
    const left = Math.max(0, d.target - bestStreak);
    return makeMedal(
      d.id,
      'discipline',
      d.name,
      d.subtitle,
      d.line,
      bestStreak >= d.target,
      `${capped} of ${d.target}`,
      left === 1 ? '1 day left' : `${left} days left`,
      capped / d.target,
    );
  });

  const achieverMedals: HonorMedal[] = [
    makeMedal(
      'achiever-25',
      'achiever',
      'Starter',
      'First goal at 25%',
      'First milestone reached.',
      bestGoalPct >= 25,
      `${Math.min(bestGoalPct, 25)}% of 25%`,
      `${Math.max(0, 25 - bestGoalPct)}% left`,
      Math.min(bestGoalPct, 25) / 25,
    ),
    makeMedal(
      'achiever-50',
      'achiever',
      'Halfway',
      'A goal at 50%',
      'Halfway to the finish line.',
      bestGoalPct >= 50,
      `${Math.min(bestGoalPct, 50)}% of 50%`,
      `${Math.max(0, 50 - bestGoalPct)}% left`,
      Math.min(bestGoalPct, 50) / 50,
    ),
    makeMedal(
      'achiever-done',
      'achiever',
      'Finisher',
      'Complete a goal',
      'You finished what you started.',
      hasFinishedGoal,
      `${finisherDone} of ${finisherTotal} sub tasks`,
      finisherTotal - finisherDone === 1
        ? '1 sub task left'
        : `${Math.max(1, finisherTotal - finisherDone)} sub tasks left`,
      finisherRatio,
    ),
    makeMedal(
      'achiever-ontime',
      'achiever',
      'Before Time',
      'Finish before the date',
      'Completed ahead of schedule.',
      hasOnTimeGoal,
      hasOnTimeGoal ? 'Earned' : 'Locked',
      'Finish a dated goal on time',
      hasOnTimeGoal ? 1 : eligibleGoals.some((g) => g.goal.target_date !== null) ? 0.2 : 0,
    ),
  ];

  const freedomMedals = freedomDefs.map((d) => {
    const capped = Math.min(maxCleanRun, d.target);
    const left = Math.max(0, d.target - maxCleanRun);
    return makeMedal(
      d.id,
      'freedom',
      d.name,
      d.subtitle,
      d.line,
      maxCleanRun >= d.target,
      `${capped} of ${d.target}`,
      left === 1 ? '1 day left' : `${left} days left`,
      capped / d.target,
    );
  });

  return [...disciplineMedals, ...achieverMedals, ...freedomMedals];
}

export function getUpNextMedals(medals: HonorMedal[], count = 3): HonorMedal[] {
  return medals
    .filter((m) => !m.earned)
    .sort((a, b) => b.progressRatio - a.progressRatio)
    .slice(0, count);
}
