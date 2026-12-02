import { PLAN_RANK, type PlanId } from '@shared/config';

/**
 * Where a confirmed payment leaves the learner's plan, so nothing they paid for is ever lost:
 * - same plan still active: the new days are added after the current end date;
 * - a higher plan: it starts now;
 * - a lower plan while a higher one is active (checkout blocks this, but a payment can still
 *   arrive): the higher plan stays and the paid days are added to it.
 */
export function planAfterPayment(
  current: { plan: PlanId; plan_expires_at: string | null } | null,
  bought: PlanId,
  days: number,
  now: number = Date.now(),
): { plan: PlanId; expiresAt: string | null } {
  const activeUntil = current && current.plan !== 'free' && (!current.plan_expires_at || Date.parse(current.plan_expires_at) > now)
    ? (current.plan_expires_at ? Date.parse(current.plan_expires_at) : null)
    : undefined;
  const add = days * 86_400_000;
  if (activeUntil !== undefined && current) {
    if (current.plan === bought || PLAN_RANK[current.plan] > PLAN_RANK[bought]) {
      // A plan with no end date (granted by an admin) keeps having none.
      return { plan: current.plan, expiresAt: activeUntil === null ? null : new Date(activeUntil + add).toISOString() };
    }
  }
  return { plan: bought, expiresAt: new Date(now + add).toISOString() };
}
