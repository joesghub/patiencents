// ─────────────────────────────────────────────────────────────────────────────
// budget.ts — Today's Budget: the core money calculation.
//
// Written as PURE functions: the same inputs always give the same output, and
// they reach for nothing outside themselves (no database, and no clock unless
// you pass one in). Pure = easy to test, and safe to move to the Vercel backend
// later (ADR-0008) without its behavior changing.
// ─────────────────────────────────────────────────────────────────────────────

// ── Data shapes (TypeScript "types") ─────────────────────────────────────────
// These describe what the data looks like. They're checked while you WRITE the
// code (your editor flags a missing/wrong field) and then vanish at runtime —
// they run no logic themselves.

// A Transaction, as far as the budget math cares, is just these three fields:
export type Transaction = {
  amount: number; // how much money, e.g. 1200
  bucket: string; // 'bills' | 'essentials' | 'usuals' (stored as text)
  is_income: boolean; // true = money coming IN, false = money going OUT
};

// A pot entry only needs its amount (how much was saved into the Patience Pot).
export type PotEntry = {
  amount: number;
};

// A profile holds the two budgeting facts we need from the user.
export type Profile = {
  monthly_income: number; // income for the period, e.g. 3200
  next_payday: string; // the next payday as text, e.g. "2026-12-01"
};

// ── Helper: how many whole days until payday? ────────────────────────────────
export function daysUntilPayday(
  payday: string, // the payday, as text like "2026-12-01"
  today: Date = new Date() // "today" — defaults to the real now, BUT a test can
  //                          pass in a fixed date so the answer never drifts as
  //                          the real calendar moves. (This is the testable bit.)
): number {
  const MS_PER_DAY = 1000 * 60 * 60 * 24;

  // Timezone trap: `new Date("2026-12-01")` parses as UTC midnight, but a local
  // clock behind UTC reads that as the evening BEFORE — enough to throw the day
  // count off by one. Fix: pin BOTH dates to a UTC midnight built from their
  // plain calendar parts (year/month/day), so the gap is always a clean whole
  // number of days, with no timezone or daylight-saving fractions leaking in.

  // today's calendar day — its LOCAL year/month/day (the user's real "today").
  const startUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());

  // payday's calendar day, split straight from the "YYYY-MM-DD" text.
  // (JS months are 0-based, so subtract 1.)
  const [year, month, day] = payday.split('-').map(Number);
  const targetUTC = Date.UTC(year, month - 1, day);

  // Both are exact UTC midnights now, so this comes out a whole number.
  const diffDays = Math.round((targetUTC - startUTC) / MS_PER_DAY);

  // Never less than 1: payday today or past → floor at 1 (we divide by this).
  return Math.max(1, diffDays);
}

// ── The main calculation: Today's Budget ─────────────────────────────────────
// Formula:  (income − everything spent − money saved in the pot) ÷ days left
export function computeTodaysBudget(
  transactions: Transaction[], // the user's transactions
  potEntries: PotEntry[], // the user's pot savings
  profile: Profile, // the user's income + next payday
  today: Date = new Date() // same testable "today" trick as above
): number {
  // 1) Add up SPENDING only.
  //    .filter(...) builds a NEW list, keeping only the rows that pass a test:
  //        (t) => !t.is_income   means "keep t if it is NOT income" (outgoing).
  //    .reduce(...) then collapses that list down to ONE number:
  //        start at 0, and for each row add its amount onto the running total.
  //        Number(t.amount) guarantees we add numbers, not text.
  const spent = transactions
    .filter((t) => !t.is_income)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  // 2) Add up everything saved into the Patience Pot (same reduce pattern).
  const potSaved = potEntries.reduce((sum, p) => sum + Number(p.amount), 0);

  // 3) What's actually left to spend before payday:
  //    income, minus what you've spent, minus what you've set aside.
  const available = Number(profile.monthly_income) - spent - potSaved;

  // 4) How many days to stretch that money over.
  const days = daysUntilPayday(profile.next_payday, today);

  // 5) Today's Budget = money left ÷ days left.
  return available / days;
}
