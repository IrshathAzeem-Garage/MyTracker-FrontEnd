import { describe, expect, it } from 'vitest';
import { addDays, diffDays, getAppDay, getIstGreeting, getWeekday } from './day';

describe('domain/day', () => {
  it('treats 01:30 IST on 25 Dec as 24 Dec (3 AM boundary)', () => {
    // 2026-12-25T01:30:00+05:30
    const d = new Date('2026-12-25T01:30:00+05:30');
    expect(getAppDay(d)).toBe('2026-12-24');
  });

  it('treats 02:59 IST on 25 Dec as 24 Dec, and 03:00 IST as 25 Dec', () => {
    expect(getAppDay(new Date('2026-12-25T02:59:59+05:30'))).toBe('2026-12-24');
    expect(getAppDay(new Date('2026-12-25T03:00:00+05:30'))).toBe('2026-12-25');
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
