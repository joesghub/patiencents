// ─────────────────────────────────────────────────────────────────────────────
// budget.test.ts — tests that PROVE budget.ts does the right math.
//
// Run with:  npm test
// Jest automatically finds this file (its name ends in ".test.ts"), runs every
// `it(...)` block, and reports pass/fail. None of this file ships in the app.
// ─────────────────────────────────────────────────────────────────────────────

// Pull the functions + types OUT of budget.ts so we can use them here.
// (This works because budget.ts marks each of them `export`.)
import {
  computeTodaysBudget,
  daysUntilPayday,
  Transaction,
  PotEntry,
  Profile,
} from './budget';

// `describe(name, fn)` just GROUPS related tests under a label — for tidiness.
describe('daysUntilPayday', () => {
  // `it(sentence, fn)` is ONE test case. The sentence states what should be true.
  it('counts whole days until the payday', () => {
    // Freeze "today" at a fixed date so the answer never drifts over time.
    // Numeric constructor = LOCAL midnight (months are 0-based → 10 = November).
    // Avoids new Date('2026-11-13'), which parses as UTC and skews the day count.
    const today = new Date(2026, 10, 13);
    // expect(ACTUAL).toBe(EXPECTED) passes only if they are equal.
    // Claim: Nov 13 → Dec 1 is 18 days.
    expect(daysUntilPayday('2026-12-01', today)).toBe(18);
  });

  it('never returns less than 1 (payday today or already past)', () => {
    const today = new Date(2026, 11, 1); // local midnight Dec 1 (11 = December)
    // Payday IS today → raw gap is 0, but the function floors it at 1:
    expect(daysUntilPayday('2026-12-01', today)).toBe(1);
    // Payday already PAST → raw gap is negative, still floored at 1:
    expect(daysUntilPayday('2026-11-01', today)).toBe(1);
    // (Two claims in one test is fine — both must pass for the test to pass.)
  });
});

describe('computeTodaysBudget', () => {
  // Shared setup, defined once and reused by every test below.
  const profile: Profile = { monthly_income: 3200, next_payday: '2026-12-01' };
  const today = new Date(2026, 10, 13); // local midnight Nov 13 → 18 days to payday

  it('spreads the available money over the days left until payday', () => {
    // Two SPENDING rows (is_income: false):
    const txns: Transaction[] = [
      { amount: 1200, bucket: 'bills', is_income: false },
      { amount: 100, bucket: 'usuals', is_income: false },
    ];
    const pot: PotEntry[] = [{ amount: 200 }];
    // Expected math:
    //   spent     = 1200 + 100            = 1300
    //   available = 3200 − 1300 − 200      = 1700
    //   budget    = 1700 ÷ 18 days
    // toBeCloseTo(value, 2) = "equal to 2 decimal places" — safe for decimals.
    expect(computeTodaysBudget(txns, pot, profile, today)).toBeCloseTo(1700 / 18, 2);
  });

  it('ignores income rows when summing spending', () => {
    const txns: Transaction[] = [
      { amount: 3200, bucket: 'bills', is_income: true }, // income — must be IGNORED
      { amount: 180, bucket: 'essentials', is_income: false },
    ];
    // Only the 180 counts as spending (the income row is filtered out):
    //   available = 3200 − 180 − 0 = 3020;  budget = 3020 ÷ 18
    expect(computeTodaysBudget(txns, [], profile, today)).toBeCloseTo(3020 / 18, 2);
  });

  it('subtracts pot savings from what is spendable', () => {
    // Run the SAME inputs twice — once with no pot, once with a 180 pot entry —
    // and compare. This isolates ONE behavior: the effect of the pot alone.
    const withoutPot = computeTodaysBudget([], [], profile, today);
    const withPot = computeTodaysBudget([], [{ amount: 180 }], profile, today);
    // Setting aside 180, spread over 18 days, should lower the budget by 180/18:
    expect(withoutPot - withPot).toBeCloseTo(180 / 18, 2);
  });
});
