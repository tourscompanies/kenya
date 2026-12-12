export const MIN_RANK_BID = 100;
export const RANK_CLAIM_INCREMENT = 500;
export const MAX_RANK_BID = 10_000_000;

/** New claims exceed an occupied position by KSh 500, accounting for an existing board total. */
export function nextRankClaim(holderAmount?: number | null, ownTotal = 0): number {
  return holderAmount == null ? MIN_RANK_BID : Math.max(MIN_RANK_BID, Number(holderAmount) + RANK_CLAIM_INCREMENT - ownTotal);
}

export function nairobiDayStart(now = new Date()): string {
  const local = new Date(now.getTime() + 3 * 3_600_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - 3 * 3_600_000).toISOString();
}
