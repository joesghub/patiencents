// useBudgetData.ts — fetch transactions + profile ONCE and derive everything the
// screens need: the day-by-day ledger, today's budget, and the Patience Pot
// (= the sum of every day's leftover = budget − spent).
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { Profile, daysUntilPayday } from './budget';
import { buildLedger, LedgerDay } from './ledger';

export type TransactionRow = {
  id: string;
  occurred_on: string;
  description: string;
  amount: number;
  bucket: string;
  is_income: boolean;
  status: 'pending' | 'confirmed';
  settles_on: string | null;
};

// One day's savings for the Savings screen.
export type SavingsDay = {
  day: string;
  amount: number; // that day's leftover (budget − spent)
  budget: number; // that day's budget
  spent: number; // that day's spending
  settled: boolean; // true = all that day's transactions have cleared
  lands: string | null; // when a not-yet-settled day will clear
};

export type BudgetData = {
  loading: boolean;
  error: string;
  ledger: LedgerDay<TransactionRow>[]; // chronological; screens reverse for newest-first
  budget: number; // today's budget
  potConfirmed: number; // sum of settled days' leftovers
  potAsOf: string; // last fully-settled day
  savingsDays: SavingsDay[]; // newest-first, for the Savings cards
  projectedPot: number; // confirmed + still-settling days
};

function todayISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function useBudgetData(): BudgetData {
  const [ledger, setLedger] = useState<LedgerDay<TransactionRow>[]>([]);
  const [budget, setBudget] = useState(0);
  const [potConfirmed, setPotConfirmed] = useState(0);
  const [potAsOf, setPotAsOf] = useState('');
  const [savingsDays, setSavingsDays] = useState<SavingsDay[]>([]);
  const [projectedPot, setProjectedPot] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const [txnRes, profileRes] = await Promise.all([
        supabase.from('transactions').select('*').order('occurred_on', { ascending: true }),
        supabase.from('profiles').select('monthly_income, next_payday').single(),
      ]);

      const firstError = txnRes.error || profileRes.error;
      if (firstError) {
        setError(firstError.message);
        setLoading(false);
        return;
      }

      const txns = (txnRes.data ?? []) as TransactionRow[];
      const profile = profileRes.data as Profile;
      const income = Number(profile.monthly_income);
      const today = todayISO();

      // Day-by-day ledger (budget as of each day — see ledger.ts).
      const days = buildLedger(txns, profile);
      setLedger(days);

      // Today's budget = money left at the start of today ÷ days to payday.
      const spentBeforeToday = txns
        .filter((t) => !t.is_income && t.occurred_on < today)
        .reduce((sum, t) => sum + Number(t.amount), 0);
      setBudget((income - spentBeforeToday) / daysUntilPayday(profile.next_payday));

      // Per-day savings (newest first). A day is "settled" if every transaction
      // that day has cleared; otherwise it is still incoming.
      const savings: SavingsDay[] = [...days].reverse().map((d) => ({
        day: d.day,
        amount: d.deposit,
        budget: d.budget,
        spent: d.spent,
        settled: d.txns.every((t) => t.status === 'confirmed'),
        lands:
          d.txns
            .filter((t) => t.status === 'pending')
            .map((t) => t.settles_on)
            .sort()
            .at(-1) ?? null,
      }));
      setSavingsDays(savings);

      // Pot = sum of settled days' leftovers; projected also adds the settling ones.
      const confirmedTotal = savings.filter((s) => s.settled).reduce((s, x) => s + x.amount, 0);
      setPotConfirmed(confirmedTotal);
      setProjectedPot(savings.reduce((s, x) => s + x.amount, 0));
      setPotAsOf(savings.find((s) => s.settled)?.day ?? today);

      setLoading(false);
    }
    load();
  }, []);

  return { loading, error, ledger, budget, potConfirmed, potAsOf, savingsDays, projectedPot };
}
