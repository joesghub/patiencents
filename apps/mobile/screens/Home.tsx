import { useEffect, useState } from 'react';
import { StyleSheet, View, FlatList } from 'react-native';
import { Text, Button, List, ActivityIndicator, Divider, Card } from 'react-native-paper';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { computeTodaysBudget, PotEntry, Profile } from '../lib/budget';

type TransactionRow = {
  id: string;
  occurred_on: string;
  description: string;
  amount: number;
  bucket: string;
  is_income: boolean;
};

export default function Home({ session }: { session: Session }) {
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [budget, setBudget] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      // Fetch the three things the budget needs, in parallel.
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
      setTransactions(txns);
      setBudget(
        computeTodaysBudget(txns, (potRes.data ?? []) as PotEntry[], profileRes.data as Profile)
      );
      setLoading(false);
    }
    load();
  }, []);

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
                description={`${item.bucket}${item.is_income ? ' · income' : ''} · ${item.occurred_on}`}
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
    backgroundColor: '#E6F4FE',
  },
  hero: {
    marginBottom: 16,
  },
  heroContent: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  heroLabel: {
    color: '#1B4965',
  },
  heroNumber: {
    color: '#1B4965',
    marginVertical: 4,
  },
  heroSub: {
    color: '#5A7A8C',
  },
  listTitle: {
    color: '#1B4965',
    marginBottom: 4,
  },
  list: {
    flex: 1,
  },
  spinner: {
    marginTop: 32,
  },
  error: {
    color: '#B3261E',
    textAlign: 'center',
    marginTop: 24,
  },
  sub: {
    color: '#1B4965',
    textAlign: 'center',
    marginBottom: 8,
  },
  amount: {
    alignSelf: 'center',
    color: '#1B4965',
  },
  button: {
    alignSelf: 'center',
    minWidth: 160,
    marginTop: 8,
  },
});
