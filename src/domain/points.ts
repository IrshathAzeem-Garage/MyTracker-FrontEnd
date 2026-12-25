import { addDays, diffDays } from './day';
import type { Goal } from './goals';
import type { QuitHabit } from './quit';
import type { DaySummary, HabitLog } from './streak';

export const POINTS = {
  CHECKIN_DAILY: 5,
  CHECKIN_STREAK_7: 30,
  CHECKIN_STREAK_30: 150,
  ROUTINE_DONE: 10,
  DAY_MET: 20,
  PERFECT_DAY: 10,
  ROUTINE_STREAK_7: 50,
  ROUTINE_STREAK_30: 250,
  ROUTINE_STREAK_100: 1000,
  MILESTONE_DONE: 50,
  MILESTONE_CAP_PER_GOAL: 10,
  GOAL_COMPLETED: 200,
  GOAL_MIN_MILESTONES: 3,
  GOAL_ON_TIME_EXTRA: 100,
  QUIT_CLEAN_DAY: 5,
  QUIT_RUN_7: 50,
  QUIT_RUN_30: 250,
  QUIT_RUN_90: 1000,
} as const;

export interface LevelInfo {
  level: number;
  currentMin: number;
  nextMin: number;
  pointsToNext: number;
  progressPct: number;
}

const LEVEL_THRESHOLDS = [0, 500, 1500, 3000, 5000, 8000];

export function levelThreshold(level: number): number {
  if (level <= 1) return 0;
  if (level <= LEVEL_THRESHOLDS.length) return LEVEL_THRESHOLDS[level - 1]!;
  return 8000 + (level - 6) * 4000;
}

export function computeLevel(points: number): LevelInfo {
  const safe = Math.max(0, points);
  let level = 1;
  while (safe >= levelThreshold(level + 1)) {
    level += 1;
  }
  const currentMin = levelThreshold(level);
  const nextMin = levelThreshold(level + 1);
  const span = nextMin - currentMin;
  const progressPct =
    span > 0 ? Math.min(100, Math.round(((safe - currentMin) / span) * 100)) : 100;
  return {
    level,
    currentMin,
    nextMin,
    pointsToNext: Math.max(0, nextMin - safe),
    progressPct,
  };
}

export function computeCheckinStreak(checkins: string[], today: string): number {
  const set = new Set(checkins.filter((d) => d <= today));
  let cursor = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function computeBestCheckinStreak(checkins: string[], today?: string): number {
  const filtered = today ? checkins.filter((d) => d <= today) : checkins;
  const days = Array.from(new Set(filtered)).sort();
  if (days.length === 0) return 0;
  let best = 0;
  let run = 0;
  let prev = '';
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    if (run > best) best = run;
    prev = d;
  }
  return best;
}

function checkinRunBonuses(checkins: string[], today: string): number {
  const days = Array.from(new Set(checkins.filter((d) => d <= today))).sort();
  if (days.length === 0) return 0;
  let bonus = 0;
  let run = 0;
  let prev = '';
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    if (run === 7) bonus += POINTS.CHECKIN_STREAK_7;
    if (run === 30) bonus += POINTS.CHECKIN_STREAK_30;
    prev = d;
  }
  return bonus;
}

function routineStreakBonuses(dayMap: Record<string, DaySummary>): number {
  const dates = Object.keys(dayMap).sort();
  let bonus = 0;
  let run = 0;
  for (const d of dates) {
    const s = dayMap[d]!;
    if (s.status === 'none' || s.status === 'open') continue;
    if (s.status === 'met') {
      run += 1;
      if (run === 7) bonus += POINTS.ROUTINE_STREAK_7;
      if (run === 30) bonus += POINTS.ROUTINE_STREAK_30;
      if (run === 100) bonus += POINTS.ROUTINE_STREAK_100;
    } else if (s.status === 'missed') {
      run = 0;
    }
    // 'frozen' keeps run unchanged without increasing it
  }
  return bonus;
}

function quitCleanRunBonus(runLength: number): number {
  let bonus = 0;
  if (runLength >= 7) bonus += POINTS.QUIT_RUN_7;
  if (runLength >= 30) bonus += POINTS.QUIT_RUN_30;
  if (runLength >= 90) bonus += POINTS.QUIT_RUN_90;
  return bonus;
}

export function computeQuitPoints(quits: QuitHabit[], today: string): number {
  let total = 0;
  for (const q of quits) {
    if (q.start_date > today) continue;
    const slipDates = Array.from(
      new Set(q.slips.map((s) => s.slip_date).filter((d) => d >= q.start_date && d <= today)),
    ).sort();

    let prev = q.start_date;
    for (const s of slipDates) {
      // Full clean days before slip; slip day earns nothing
      const cleanDays = Math.max(0, diffDays(prev, s));
      total += cleanDays * POINTS.QUIT_CLEAN_DAY + quitCleanRunBonus(cleanDays);
      // Next run starts the day after the slip
      prev = addDays(s, 1);
    }
    if (prev <= today) {
      const cleanDays = Math.max(0, diffDays(prev, today));
      total += cleanDays * POINTS.QUIT_CLEAN_DAY + quitCleanRunBonus(cleanDays);
    }
  }
  return total;
}

export function computePoints(params: {
  checkins: string[];
  logs: HabitLog[];
  dayMap: Record<string, DaySummary>;
  goals: Goal[];
  quits: QuitHabit[];
  today: string;
}): number {
  const { checkins, logs, dayMap, goals, quits, today } = params;

  // 1. Check-ins
  const validCheckins = Array.from(new Set(checkins.filter((d) => d <= today)));
  let total = validCheckins.length * POINTS.CHECKIN_DAILY + checkinRunBonuses(validCheckins, today);

  // 2. Routines & day met / perfect day / routine streaks
  const doneRoutines = logs.filter((l) => l.status === 'done' && l.log_date <= today).length;
  total += doneRoutines * POINTS.ROUTINE_DONE;

  for (const s of Object.values(dayMap)) {
    if (s.status === 'met') {
      total += POINTS.DAY_MET;
      if (s.scheduled > 0 && s.done >= s.scheduled) {
        total += POINTS.PERFECT_DAY;
      }
    }
  }
  total += routineStreakBonuses(dayMap);

  // 3. Goals & milestones
  for (const g of goals) {
    const doneMilestones = g.milestones.filter((m) => m.done_on !== null);
    const counted = Math.min(POINTS.MILESTONE_CAP_PER_GOAL, doneMilestones.length);
    total += counted * POINTS.MILESTONE_DONE;

    if (
      g.milestones.length >= POINTS.GOAL_MIN_MILESTONES &&
      doneMilestones.length === g.milestones.length
    ) {
      total += POINTS.GOAL_COMPLETED;
      if (g.target_date) {
        const latestDone = doneMilestones.reduce(
          (max, m) => (m.done_on && m.done_on > max ? m.done_on : max),
          '',
        );
        if (latestDone && latestDone <= g.target_date) {
          total += POINTS.GOAL_ON_TIME_EXTRA;
        }
      }
    }
  }

  // 4. Quit habits
  total += computeQuitPoints(quits, today);

  return Math.max(0, total);
}

export interface TodayPointRow {
  label: string;
  detail: string;
  points: number;
  earned: boolean;
}

export function computeTodayPointsBreakdown(params: {
  checkins: string[];
  checkinStreak: number;
  doneToday: number;
  scheduledToday: number;
  goals: Goal[];
  quits: QuitHabit[];
  today: string;
}): { rows: TodayPointRow[]; earnedToday: number } {
  const { checkins, checkinStreak, doneToday, scheduledToday, goals, quits, today } = params;

  const checkedInToday = checkins.includes(today);
  const need = Math.ceil(scheduledToday * 0.8);
  const met = scheduledToday > 0 && doneToday >= need;
  const perfect = scheduledToday > 0 && doneToday === scheduledToday;
  const left = Math.max(0, need - doneToday);

  const cleanQuitsToday = quits.filter(
    (q) => q.start_date < today && !q.slips.some((s) => s.slip_date === today),
  ).length;

  const milestonesToday = goals.reduce(
    (sum, g) => sum + g.milestones.filter((m) => m.done_on === today).length,
    0,
  );

  const rows: TodayPointRow[] = [
    {
      label: 'Daily check-in',
      detail:
        checkinStreak > 0
          ? `${checkinStreak} ${checkinStreak === 1 ? 'day' : 'days'} in a row`
          : 'Open the app today',
      points: POINTS.CHECKIN_DAILY,
      earned: checkedInToday,
    },
    {
      label: 'Routines done',
      detail: `${doneToday} × ${POINTS.ROUTINE_DONE}`,
      points: doneToday > 0 ? doneToday * POINTS.ROUTINE_DONE : POINTS.ROUTINE_DONE,
      earned: doneToday > 0,
    },
    {
      label: 'Day target (80%)',
      detail:
        scheduledToday === 0
          ? 'No routines scheduled'
          : met
            ? 'Reached'
            : `${left} more to go`,
      points: POINTS.DAY_MET,
      earned: met,
    },
    {
      label: 'Perfect day',
      detail: 'All routines done',
      points: POINTS.PERFECT_DAY,
      earned: perfect,
    },
    {
      label: 'Quit habits',
      detail:
        cleanQuitsToday > 0
          ? `${cleanQuitsToday} clean ${cleanQuitsToday === 1 ? 'habit' : 'habits'} × ${POINTS.QUIT_CLEAN_DAY}`
          : '5 per clean day',
      points: cleanQuitsToday > 0 ? cleanQuitsToday * POINTS.QUIT_CLEAN_DAY : POINTS.QUIT_CLEAN_DAY,
      earned: cleanQuitsToday > 0,
    },
    {
      label: 'Goal sub task',
      detail:
        milestonesToday > 0
          ? `${milestonesToday} completed today`
          : '50 each, 200 when the goal is done',
      points: milestonesToday > 0 ? milestonesToday * POINTS.MILESTONE_DONE : POINTS.MILESTONE_DONE,
      earned: milestonesToday > 0,
    },
  ];

  const earnedToday = rows.filter((r) => r.earned).reduce((s, r) => s + r.points, 0);
  return { rows, earnedToday };
}
