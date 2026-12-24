import { diffDays } from './day';

export interface Slip {
  quit_id: string;
  slip_date: string;
  trigger: string;
}

export interface QuitHabit {
  id: string;
  name: string;
  start_date: string;
  slips: Slip[];
}

export interface QuitStats {
  daysClean: number;
  bestRun: number;
  nextMilestone: number;
  daysToNext: number;
  progressPct: number;
}

const FIXED_MILESTONES = [7, 14, 30, 60, 90, 180];

export function nextQuitMilestone(daysClean: number): number {
  for (const m of FIXED_MILESTONES) {
    if (m > daysClean) return m;
  }
  let m = 270;
  while (m <= daysClean) m += 90;
  return m;
}

export function computeQuitStats(quit: QuitHabit, today: string): QuitStats {
  const slipDates = Array.from(
    new Set(quit.slips.map((s) => s.slip_date).filter((d) => d >= quit.start_date && d <= today)),
  ).sort();

  const latestSlip = slipDates.length > 0 ? slipDates[slipDates.length - 1]! : null;
  const anchor = latestSlip ?? quit.start_date;
  const daysClean = Math.max(0, diffDays(anchor, today));

  let bestRun = daysClean;
  let prev = quit.start_date;
  for (const s of slipDates) {
    const run = Math.max(0, diffDays(prev, s));
    if (run > bestRun) bestRun = run;
    prev = s;
  }

  const nextMilestone = nextQuitMilestone(daysClean);
  const daysToNext = Math.max(0, nextMilestone - daysClean);
  const progressPct = Math.min(100, Math.round((daysClean / nextMilestone) * 100));

  return { daysClean, bestRun, nextMilestone, daysToNext, progressPct };
}
