// pot.test.ts — proves the Patience Pot math from ADR-0008. Run with: npm test
import { dailySpending, computePotDeposit, PotTransaction } from './pot';

// For the injection test, rows also carry a settlement status.
type Row = PotTransaction & { status: 'pending' | 'confirmed' };

describe('dailySpending', () => {
  it('sums only the spending that happened on the given day', () => {
    const txns: PotTransaction[] = [
      { occurred_on: '2026-11-16', amount: 18, is_income: false },
      { occurred_on: '2026-11-16', amount: 14, is_income: false },
      { occurred_on: '2026-11-15', amount: 99, is_income: false }, // other day → ignored
    ];
    // 18 + 14 = 32; the 99 from the 15th is filtered out.
    expect(dailySpending(txns, '2026-11-16')).toBe(32);
  });

  it('ignores income rows', () => {
    const txns: PotTransaction[] = [
      { occurred_on: '2026-11-16', amount: 3200, is_income: true }, // income → ignored
      { occurred_on: '2026-11-16', amount: 20, is_income: false },
    ];
    expect(dailySpending(txns, '2026-11-16')).toBe(20);
  });

  it('is 0 on a day with no spending', () => {
    expect(dailySpending([], '2026-11-16')).toBe(0);
  });

  it('counts only confirmed rows when a confirmed-only list is injected', () => {
    const rows: Row[] = [
      { occurred_on: '2026-11-16', amount: 50, is_income: false, status: 'confirmed' },
      { occurred_on: '2026-11-16', amount: 18, is_income: false, status: 'pending' },
    ];
    // Projected view — pass everything, both rows count:
    expect(dailySpending(rows, '2026-11-16')).toBe(68);
    // Confirmed view — inject a pre-filtered list; the pending 18 drops out.
    // Same function, different rows in — that's the whole settlement trick.
    const confirmed = rows.filter((t) => t.status === 'confirmed');
    expect(dailySpending(confirmed, '2026-11-16')).toBe(50);
  });
});

describe('computePotDeposit', () => {
  it('deposits the unspent part of the budget', () => {
    expect(computePotDeposit(80, 50)).toBe(30); // 80 − 50
  });
  it('deposits the whole budget when nothing was spent', () => {
    expect(computePotDeposit(80, 0)).toBe(80);
  });
  it('deposits 0 at break-even (spent exactly the budget)', () => {
    expect(computePotDeposit(80, 80)).toBe(0);
  });
  it('deposits 0 on overspend — never negative (the floor)', () => {
    expect(computePotDeposit(80, 120)).toBe(0); // 80 − 120 = −40 → floored to 0
  });
});
