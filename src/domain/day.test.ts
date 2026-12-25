import { describe, expect, it } from 'vitest';
import { addDays, diffDays, getAppDay, getIstGreeting, getWeekday } from './day';

describe('domain/day', () => {
  it('returns the local calendar date even just after midnight', () => {
    const earlyMorning = new Date(2026, 11, 26, 0, 34, 0);
    expect(getAppDay(earlyMorning)).toBe('2026-12-26');
  });

  it('uses local date rather than UTC date when near midnight', () => {
    const lateNightLocal = new Date(2026, 11, 25, 23, 55, 0);
    expect(getAppDay(lateNightLocal)).toBe('2026-12-25');
  });

  it('computes addDays, diffDays, and ISO weekday', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffDays('2026-12-20', '2026-12-24')).toBe(4);
    // 2026-12-24 is Thursday (4)
    expect(getWeekday('2026-12-24')).toBe(4);
    // 2026-12-27 is Sunday (7)
    expect(getWeekday('2026-12-27')).toBe(7);
  });

  it('returns IST time-based greeting at all boundary times', () => {
    expect(getIstGreeting('Chief', new Date('2026-12-25T04:59:59+05:30'))).toBe(
      'Good evening, Chief',
    );
    expect(getIstGreeting('Chief', new Date('2026-12-25T05:00:00+05:30'))).toBe(
      'Good morning, Chief',
    );
    expect(getIstGreeting('Chief', new Date('2026-12-25T11:59:59+05:30'))).toBe(
      'Good morning, Chief',
    );
    expect(getIstGreeting('Chief', new Date('2026-12-25T12:00:00+05:30'))).toBe(
      'Good afternoon, Chief',
    );
    expect(getIstGreeting('Chief', new Date('2026-12-25T16:59:59+05:30'))).toBe(
      'Good afternoon, Chief',
    );
    expect(getIstGreeting('Chief', new Date('2026-12-25T17:00:00+05:30'))).toBe(
      'Good evening, Chief',
    );
    expect(getIstGreeting('Chief', new Date('2026-12-25T00:00:00+05:30'))).toBe(
      'Good evening, Chief',
    );
  });
});
