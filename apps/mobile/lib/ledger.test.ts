// ledger.test.ts — proves the day-by-day budget ledger and the savings summary.
import { buildLedger, summarizeSavings } from './ledger';
import { Profile } from './budget';

// Small round numbers so the math is easy to check by hand.
// Income $300, payday Jan 11 → Jan 1 is 10 days out, Jan 2 is 9, Jan 3 is 8.
const profile: Profile = { monthly_income: 300, next_payday: '2026-01-11' };

type Row = {
  occurred_on: string;
  amount: number;
  is_income: boolean;
  status: 'pending' | 'confirmed';
  settles_on: string | null;
};

const txns: Row[] = [
  { occurred_on: '2026-01-01', amount: 10, is_income: false, status: 'confirmed', settles_on: null },
  { occurred_on: '2026-01-02', amount: 40, is_income: false, status: 'confirmed', settles_on: null },
  { occurred_on: '2026-01-03', amount: 20, is_income: false, status: 'pending', settles_on: '2026-01-06' },
];

describe('buildLedger', () => {
  const ledger = buildLedger(txns, profile);

  it('makes one entry per day, oldest first', () => {
    expect(ledger.map((d) => d.day)).toEqual(['2026-01-01', '2026-01-02', '2026-01-03']);
  });

  it('budget for a day = money left at its start ÷ days to payday', () => {
    // Jan 1: nothing spent yet → 300 ÷ 10 = 30.
    expect(ledger[0].budget).toBeCloseTo(30, 2);
    // Jan 3: 10 + 40 spent before it → (300 − 50) ÷ 8 = 31.25.
    expect(ledger[2].budget).toBeCloseTo(31.25, 2);
  });

  it('deposit = budget − spent', () => {
    expect(ledger[0].deposit).toBeCloseTo(20, 2); // 30 − 10
    expect(ledger[2].deposit).toBeCloseTo(11.25, 2); // 31.25 − 20
  });

  it('floors the deposit at 0 on an overspend day', () => {
    // Jan 2: budget ≈ 32.22, spent 40 → would be negative, floored to 0.
    expect(ledger[1].deposit).toBe(0);
  });

  it('ignores income rows when summing a day’s spending', () => {
    const withIncome: Row[] = [
      { occurred_on: '2026-01-01', amount: 500, is_income: true, status: 'confirmed', settles_on: null },
      { occurred_on: '2026-01-01', amount: 10, is_income: false, status: 'confirmed', settles_on: null },
    ];
    expect(buildLedger(withIncome, profile)[0].spent).toBe(10);
  });
});

describe('summarizeSavings', () => {
  const summary = summarizeSavings(buildLedger(txns, profile));

  it('lists days newest-first', () => {
    expect(summary.savingsDays.map((s) => s.day)).toEqual([
      '2026-01-03',
      '2026-01-02',
      '2026-01-01',
    ]);
  });

  it('counts only settled days in the confirmed pot', () => {
    // Settled: Jan 1 (20) + Jan 2 (0) = 20. Jan 3 is still pending.
    expect(summary.potConfirmed).toBeCloseTo(20, 2);
  });

  it('adds the still-settling day to the projection', () => {
    // 20 confirmed + 11.25 incoming = 31.25.
    expect(summary.projectedPot).toBeCloseTo(31.25, 2);
  });

  it('marks the pending day as not settled, with its settle date', () => {
    expect(summary.savingsDays[0].settled).toBe(false);
    expect(summary.savingsDays[0].lands).toBe('2026-01-06');
  });

  it('reports the most recent settled day as potAsOf', () => {
    expect(summary.potAsOf).toBe('2026-01-02');
  });
});
