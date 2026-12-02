import { describe, expect, it } from 'vitest';
import { planAfterPayment } from '../worker/lib/plan-change';

const NOW = Date.parse('2026-12-02T00:00:00.000Z');
const day = (n: number) => new Date(NOW + n * 86_400_000).toISOString();

describe('planAfterPayment: nothing paid for is lost', () => {
  it('a new subscriber gets the plan from today', () => {
    expect(planAfterPayment({ plan: 'free', plan_expires_at: null }, 'plus', 31, NOW)).toEqual({ plan: 'plus', expiresAt: day(31) });
  });
  it('renewing the same plan adds the days after the current end', () => {
    expect(planAfterPayment({ plan: 'plus', plan_expires_at: day(10) }, 'plus', 31, NOW)).toEqual({ plan: 'plus', expiresAt: day(41) });
  });
  it('an expired plan restarts from today', () => {
    expect(planAfterPayment({ plan: 'plus', plan_expires_at: day(-5) }, 'plus', 31, NOW)).toEqual({ plan: 'plus', expiresAt: day(31) });
  });
  it('upgrading starts the higher plan today', () => {
    expect(planAfterPayment({ plan: 'plus', plan_expires_at: day(10) }, 'academy', 31, NOW)).toEqual({ plan: 'academy', expiresAt: day(31) });
  });
  it('paying for a lower plan keeps the higher one and adds the days to it', () => {
    expect(planAfterPayment({ plan: 'academy', plan_expires_at: day(20) }, 'plus', 31, NOW)).toEqual({ plan: 'academy', expiresAt: day(51) });
  });
  it('a plan granted with no end date keeps having none', () => {
    expect(planAfterPayment({ plan: 'academy', plan_expires_at: null }, 'plus', 31, NOW)).toEqual({ plan: 'academy', expiresAt: null });
    expect(planAfterPayment({ plan: 'plus', plan_expires_at: null }, 'plus', 365, NOW)).toEqual({ plan: 'plus', expiresAt: null });
  });
  it('a missing user record still produces a plan', () => {
    expect(planAfterPayment(null, 'plus', 31, NOW)).toEqual({ plan: 'plus', expiresAt: day(31) });
  });
});
