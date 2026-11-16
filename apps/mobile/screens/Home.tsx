import { useEffect, useState } from 'react';
import { StyleSheet, View, FlatList } from 'react-native';
import { Text, Button, List, ActivityIndicator, Divider, Card } from 'react-native-paper';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { computeTodaysBudget, PotEntry, Profile } from '../lib/budget';
import { dailySpending, computePotDeposit } from '../lib/pot';
import { colors } from '../lib/theme';

type TransactionRow = {
  id: string;
  occurred_on: string;
  description: string;
  amount: number;
  bucket: string;
  is_income: boolean;
  status: 'pending' | 'confirmed'; // from ADR-0008's status column
  settles_on: string | null; // when a pending row clears
};

// One line of the "incoming" forecast: a day's projected pot deposit + when it lands.
type Incoming = { day: string; amount: number; lands: string | null };

// Today as a local "YYYY-MM-DD" string (same calendar-parts trick as budget.ts).
function todayISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export default function Home({ session }: { session: Session }) {
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [budget, setBudget] = useState<number | null>(null);
  const [potConfirmed, setPotConfirmed] = useState(0); // settled pot balance
  const [potAsOf, setPotAsOf] = useState(''); // last fully-settled day
  const [incoming, setIncoming] = useState<Incoming[]>([]); // the forecast
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      // Fetch the three things the budget + pot need, in parallel.
      const [txnRes, potRes, profileRes] = await Promise.all([
        supabase.from('transactions').select('*').order('occurred_on', { ascending: true }),
        supabase.from('pot_entries').select('amount'),
        supabase.from('profiles').select('monthly_income, next_payday').single(),
      ]);

      const firstError = txnRes.error || potRes.error || profileRes.error;
      if (firstError) {
        setError(firstError.message);
        setLoading(false);
        return;
      }

      const txns = (txnRes.data ?? []) as TransactionRow[];
      const pot = (potRes.data ?? []) as PotEntry[];
      const profile = profileRes.data as Profile;
      setTransactions(txns);

      // Today's Budget (includes pending spending — the cautious ceiling, ADR-0008).
      const budgetNum = computeTodaysBudget(txns, pot, profile);
      setBudget(budgetNum);

      // ── Patience Pot (ADR-0008) ──────────────────────────────────────────
      // Confirmed balance = the settled pot ledger; "as of" = last confirmed day.
      const confirmed = txns.filter((t) => t.status === 'confirmed');
      const confirmedPot = pot.reduce((sum, p) => sum + Number(p.amount), 0);
      const lastConfirmedDay =
        confirmed.map((t) => t.occurred_on).sort().at(-1) ?? todayISO();
      setPotConfirmed(confirmedPot);
      setPotAsOf(lastConfirmedDay);

      // Incoming forecast = each day that still has pending charges → its
      // projected deposit (budget − that day's spending, floored), dated by the
      // latest settlement of that day's pending rows.
      const pending = txns.filter((t) => t.status === 'pending');
      const pendingDays = [...new Set(pending.map((t) => t.occurred_on))];
      const forecast: Incoming[] = pendingDays
        .map((day) => {
          const deposit = computePotDeposit(budgetNum, dailySpending(txns, day));
          const lands = pending
            .filter((t) => t.occurred_on === day)
            .map((t) => t.settles_on)
            .sort()
            .at(-1) ?? null;
          return { day, amount: deposit, lands };
        })
        .filter((row) => row.amount > 0);
      setIncoming(forecast);

      setLoading(false);
    }
    load();
  }, []);

  // Projected pot = what's confirmed now plus everything still incoming.
  const projectedPot = potConfirmed + incoming.reduce((s, i) => s + i.amount, 0);

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator style={styles.spinner} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <>
          <Card style={styles.hero} mode="elevated">
            <Card.Content style={styles.heroContent}>
              <Text variant="labelLarge" style={styles.heroLabel}>
                Today's Budget
              </Text>
              <Text variant="displaySmall" style={styles.heroNumber}>
                ${(budget ?? 0).toFixed(2)}
              </Text>
              <Text variant="bodySmall" style={styles.heroSub}>
                to spend today
              </Text>
            </Card.Content>
          </Card>

          <Card style={styles.pot} mode="elevated">
            <Card.Content>
              <Text variant="labelLarge" style={styles.heroLabel}>
                Patience Pot
              </Text>
              <Text variant="headlineMedium" style={styles.heroNumber}>
                ${potConfirmed.toFixed(2)}
              </Text>
              <Text variant="bodySmall" style={styles.heroSub}>
                saved · as of {potAsOf}
              </Text>

              {incoming.length > 0 && (
                <>
                  <Divider style={styles.potDivider} />
                  <Text variant="labelMedium" style={styles.incomingLabel}>
                    Incoming
                  </Text>
                  {incoming.map((row) => (
                    <View key={row.day} style={styles.incomingRow}>
                      <Text style={styles.incomingText}>
                        +${row.amount.toFixed(2)}
                      </Text>
                      <Text style={styles.incomingText}>
                        lands {row.lands ?? 'soon'}
                      </Text>
                    </View>
                  ))}
                  <Text variant="bodySmall" style={styles.heroSub}>
                    projected ${projectedPot.toFixed(2)}
                  </Text>
                </>
              )}
            </Card.Content>
          </Card>

          <Text variant="titleMedium" style={styles.listTitle}>
            Recent transactions
          </Text>
          <FlatList
            style={styles.list}
            data={transactions}
            keyExtractor={(t) => t.id}
            ItemSeparatorComponent={Divider}
            renderItem={({ item }) => (
              <List.Item
                title={item.description}
                titleStyle={styles.txnTitle}
                descriptionStyle={styles.txnDesc}
                description={`${item.bucket}${item.is_income ? ' · income' : ''}${
                  item.status === 'pending' ? ' · pending' : ''
                } · ${item.occurred_on}`}
                right={() => (
                  <Text style={styles.amount}>
                    {item.is_income ? '+' : '-'}${Number(item.amount).toFixed(2)}
                  </Text>
                )}
              />
            )}
            ListEmptyComponent={<Text style={styles.sub}>No transactions yet.</Text>}
          />
        </>
      )}

      <Button mode="outlined" onPress={() => supabase.auth.signOut()} style={styles.button}>
        Sign out
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: colors.green,
  },
  hero: {
    marginBottom: 12,
    backgroundColor: colors.greenCard,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  pot: {
    marginBottom: 16,
    backgroundColor: colors.greenCard,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  heroContent: { alignItems: 'center', paddingVertical: 8 },
  heroLabel: { color: colors.mint },
  heroNumber: { color: colors.gold, marginVertical: 4 },
  heroSub: { color: colors.mint },
  potDivider: { marginVertical: 10 },
  incomingLabel: { color: colors.mint, marginBottom: 4 },
  incomingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  incomingText: { color: colors.cream },
  listTitle: { color: colors.cream, marginBottom: 4 },
  txnTitle: { color: colors.cream },
  txnDesc: { color: colors.mint },
  list: { flex: 1 },
  spinner: { marginTop: 32 },
  error: { color: '#FF8A80', textAlign: 'center', marginTop: 24 },
  sub: { color: colors.creamDim, textAlign: 'center', marginBottom: 8 },
  amount: { alignSelf: 'center', color: colors.cream },
  button: { alignSelf: 'center', minWidth: 160, marginTop: 8 },
});
