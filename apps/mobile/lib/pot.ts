// ─────────────────────────────────────────────────────────────────────────────
// pot.ts — Patience Pot math (ADR-0008).
//
// A day's pot deposit = whatever of that day's budget went unspent, floored at
// 0. Pure functions, like budget.ts: same inputs → same output, no clock, no DB.
//
// Settlement (pending vs confirmed) is handled by INJECTION — you filter the
// transactions before passing them in. The confirmed pot and the projected pot
// are the SAME function fed different rows, exactly like passing `today` into
// daysUntilPayday.
// ─────────────────────────────────────────────────────────────────────────────

// What the pot math needs from a transaction. (A superset lives in the DB row;
// these are just the fields this file reads.)
export type PotTransaction = {
  occurred_on: string; // the day it happened, as "YYYY-MM-DD"
  amount: number; // how much
  is_income: boolean; // true = money in (ignored here), false = spending
};

// ── How much did the user SPEND on one specific day? ─────────────────────────
// Keep only rows for that day, drop income, add up the rest.
export function dailySpending(transactions: PotTransaction[], date: string): number {
  return transactions
    // Same day? occurred_on and date are both "YYYY-MM-DD", so string === works.
    .filter((t) => t.occurred_on === date)
    // Spending only — income never counts as spending (same rule as the budget).
    .filter((t) => !t.is_income)
    // Collapse to one total (0 if nothing passed the filters).
    .reduce((sum, t) => sum + Number(t.amount), 0);
}

// ── One day's pot deposit ────────────────────────────────────────────────────
// Leftover = budget − spent. Floored at 0 so an overspend day deposits nothing
// and the pot never goes backward (the budget absorbs overspend, not the pot).
export function computePotDeposit(dailyBudget: number, daySpending: number): number {
  return Math.max(0, dailyBudget - daySpending);
}
