// useBudgetData.ts — fetch transactions + profile and derive everything the
// screens need: the day-by-day ledger, today's budget, and the Patience Pot
// (= the sum of every day's leftover = budget − spent). Exposes `reload` so the
// screens can refresh after the user adds a transaction.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { Profile, daysUntilPayday } from './budget';
import { buildLedger, LedgerDay, SavingsDay, summarizeSavings } from './ledger';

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

export type WishlistItem = {
  id: string;
  name: string;
  price: number;
  url: string | null;
};

export type BudgetData = {
  loading: boolean;
  error: string;
  needsOnboarding: boolean; // true for a new account with no income set
  ledger: LedgerDay<TransactionRow>[];
  budget: number;
  potConfirmed: number;
  potAsOf: string;
  savingsDays: SavingsDay[];
  projectedPot: number;
  wishlist: WishlistItem[];
  savingsRate: number; // average saved per day, for the Buy Day projection
  reload: () => void; // re-fetch everything (call after a write)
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
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [savingsRate, setSavingsRate] = useState(0);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // load() is wrapped in useCallback so we can both run it on mount AND hand it
  // back as `reload` with a stable identity.
  const load = useCallback(async () => {
    const [txnRes, profileRes, wishRes] = await Promise.all([
      supabase.from('transactions').select('*').order('occurred_on', { ascending: true }),
      supabase.from('profiles').select('monthly_income, next_payday').single(),
      supabase.from('wishlist_items').select('id, name, price, url').order('created_at', { ascending: true }),
    ]);

    const firstError = txnRes.error || profileRes.error || wishRes.error;
    if (firstError) {
      setError(firstError.message);
      setLoading(false);
      return;
    }

    const txns = (txnRes.data ?? []) as TransactionRow[];
    const profile = profileRes.data as Profile;
    const income = Number(profile.monthly_income);
    const today = todayISO();

    // Brand-new account (no income/payday yet) → route to onboarding, skip math.
    if (!income || income <= 0 || !profile.next_payday) {
      setNeedsOnboarding(true);
      setLoading(false);
      return;
    }
    setNeedsOnboarding(false);

    const days = buildLedger(txns, profile);
    setLedger(days);

    // Today's Budget = what's left to spend TODAY: the start-of-day allowance
    // (money ÷ days to payday) minus what's already been spent today. Logging a
    // spend lowers THIS number — it hits the budget, not past savings.
    const spentBeforeToday = txns
      .filter((t) => !t.is_income && t.occurred_on < today)
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const spentToday = txns
      .filter((t) => !t.is_income && t.occurred_on === today)
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const allowance = (income - spentBeforeToday) / daysUntilPayday(profile.next_payday);
    setBudget(allowance - spentToday);

    const summary = summarizeSavings(days);
    setSavingsDays(summary.savingsDays);
    setPotConfirmed(summary.potConfirmed);
    setProjectedPot(summary.projectedPot);
    setPotAsOf(summary.potAsOf ?? today);

    // Saving pace = average of recent settled days' leftovers (ADR-0007 smoothing).
    const settled = summary.savingsDays.filter((s) => s.settled).slice(0, 14);
    setSavingsRate(settled.length ? settled.reduce((s, x) => s + x.amount, 0) / settled.length : 0);
    setWishlist((wishRes.data ?? []) as WishlistItem[]);

    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return {
    loading,
    error,
    needsOnboarding,
    ledger,
    budget,
    potConfirmed,
    potAsOf,
    savingsDays,
    projectedPot,
    wishlist,
    savingsRate,
    reload: load,
  };
}
