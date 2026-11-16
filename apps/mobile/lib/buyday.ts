// buyday.ts — Buy Day as a live projection (ADR-0007). We don't set a deadline;
// we compute the date you can afford an item from your actual saving pace, so it
// can never "arrive" underfunded. Pure + testable.

export type BuyDayProjection =
  | { state: 'affordable' } // the pot already covers it
  | { state: 'no_rate' } // not saving yet, so no date can be computed
  | { state: 'projected'; date: string; daysToGo: number };

export function projectBuyDay(
  price: number,
  potBalance: number,
  dailyRate: number, // average saved per day
  today: Date = new Date()
): BuyDayProjection {
  const remaining = price - potBalance;
  if (remaining <= 0) return { state: 'affordable' };
  if (dailyRate <= 0) return { state: 'no_rate' };

  const daysToGo = Math.ceil(remaining / dailyRate);
  const target = new Date(today);
  target.setDate(target.getDate() + daysToGo);
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return { state: 'projected', date: `${target.getFullYear()}-${mm}-${dd}`, daysToGo };
}
