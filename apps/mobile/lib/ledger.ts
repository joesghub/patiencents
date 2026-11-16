// ledger.ts — build a day-by-day ledger so the UI can show, for each day, the
// budget AS OF that day (it shrinks as money is spent), what was spent, and what
// went to the pot. This is the "watch the budget change over time" view.
import { daysUntilPayday, Profile } from './budget';

// The minimum a transaction needs to be ledgered. Generic keeps the caller's
// richer row type (ids, descriptions) flowing through unchanged.
type Txn = {
  occurred_on: string;
  amount: number;
  is_income: boolean;
};

export type LedgerDay<T extends Txn = Txn> = {
  day: string; // "YYYY-MM-DD"
  spent: number; // spending that day (income rows ignored)
  budget: number; // the daily budget as of the START of that day
  deposit: number; // what the pot earned that day = max(0, budget − spent)
  txns: T[]; // that day's transactions
};

export function buildLedger<T extends Txn>(
  transactions: T[],
  profile: Profile
): LedgerDay<T>[] {
  const income = Number(profile.monthly_income);

  // 1. Group transactions by their day.
  const byDay = new Map<string, T[]>();
  for (const t of transactions) {
    if (!byDay.has(t.occurred_on)) byDay.set(t.occurred_on, []);
    byDay.get(t.occurred_on)!.push(t);
  }

  // 2. Walk the days in order, carrying how much has been spent BEFORE each day.
  const days = [...byDay.keys()].sort(); // ascending (oldest first)
  let spentBefore = 0;
  const result: LedgerDay<T>[] = [];

  for (const day of days) {
    const txns = byDay.get(day)!;
    const spent = txns
      .filter((t) => !t.is_income)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    // Budget for this day = money still available at its start, spread over the
    // days left until payday. As `spentBefore` grows, this budget shrinks.
    const [y, m, d] = day.split('-').map(Number);
    const dayDate = new Date(y, m - 1, d);
    const daysLeft = daysUntilPayday(profile.next_payday, dayDate);
    const budget = (income - spentBefore) / daysLeft;

    // What this day banked into the pot = leftover budget, never negative.
    const deposit = Math.max(0, budget - spent);
    result.push({ day, spent, budget, deposit, txns });

    spentBefore += spent; // today's spending counts against tomorrow's budget
  }

  return result; // chronological; reverse in the UI for newest-first
}
