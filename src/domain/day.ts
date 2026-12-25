const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_CUTOFF_HOURS = 3;
const DAY_MS = 86_400_000;

/**
 * Returns the app day (YYYY-MM-DD) in Asia/Kolkata where the day ends at 3:00 AM.
 * Example: 2026-12-25 01:30 IST -> "2026-12-24".
 */
export function getAppDay(now: Date = new Date()): string {
  const istMs = now.getTime() + IST_OFFSET_MS;
  const shifted = new Date(istMs - DAY_CUTOFF_HOURS * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

export function parseYmdUtc(ymd: string): Date {
  const [y = 2026, m = 1, d = 1] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(ymd: string, delta: number): string {
  const dt = parseYmdUtc(ymd);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

/** Returns (b - a) in whole calendar days. */
export function diffDays(a: string, b: string): number {
  return Math.round((parseYmdUtc(b).getTime() - parseYmdUtc(a).getTime()) / DAY_MS);
}

/** ISO weekday: 1 = Monday ... 7 = Sunday */
export function getWeekday(ymd: string): number {
  const day = parseYmdUtc(ymd).getUTCDay();
  return day === 0 ? 7 : day;
}

export function getMonthDays(year: number, monthIndex0: number): string[] {
  const days: string[] = [];
  const count = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
  for (let d = 1; d <= count; d += 1) {
    const mm = String(monthIndex0 + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    days.push(`${year}-${mm}-${dd}`);
  }
  return days;
}

export function formatAppDayHeading(ymd: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(parseYmdUtc(ymd));
}

export function formatShortDay(ymd: string): { label: string; dayNum: string } {
  const dt = parseYmdUtc(ymd);
  const label = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(dt);
  const dayNum = String(dt.getUTCDate());
  return { label, dayNum };
}

export function formatMonthTitle(year: number, monthIndex0: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, monthIndex0, 1)));
}

export function getDayOfYear(ymd: string): number {
  const dt = parseYmdUtc(ymd);
  const start = Date.UTC(dt.getUTCFullYear(), 0, 1);
  return Math.floor((dt.getTime() - start) / DAY_MS) + 1;
}

/**
 * Returns a time-based greeting using Asia/Kolkata (IST) wall-clock time:
 * - 05:00 to 11:59: Good morning
 * - 12:00 to 16:59: Good afternoon
 * - 17:00 to 04:59: Good evening
 */
export function getIstGreeting(name: string, now: Date = new Date()): string {
  const istHour = new Date(now.getTime() + IST_OFFSET_MS).getUTCHours();
  const prefix =
    istHour >= 5 && istHour < 12
      ? 'Good morning'
      : istHour >= 12 && istHour < 17
        ? 'Good afternoon'
        : 'Good evening';
  return `${prefix}, ${name}`;
}
