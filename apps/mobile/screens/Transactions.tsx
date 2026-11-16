// Transactions.tsx — cards, newest day first. Each day opens with a "Daily
// Budget" card, then that day's transaction cards (amount + date · status).
import { StyleSheet, View, ScrollView } from 'react-native';
import { Text, Card, ActivityIndicator } from 'react-native-paper';
import { colors } from '../lib/theme';
import { formatDate } from '../lib/format';
import { BudgetData } from '../lib/useBudgetData';

type Props = { data: BudgetData };

export default function Transactions({ data }: Props) {
  const days = [...data.ledger].reverse(); // newest day first

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Transactions</Text>
      </View>

      {data.loading ? (
        <ActivityIndicator style={styles.spinner} />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {days.map((day) => (
            <View key={day.day}>
              {/* The daily-budget marker card for this day. */}
              <Card style={styles.budgetCard} mode="contained">
                <Card.Content style={styles.budgetContent}>
                  <Text style={styles.budgetLabel}>Daily Budget: ${day.budget.toFixed(2)}</Text>
                  <Text style={styles.budgetDate}>{formatDate(day.day)}</Text>
                </Card.Content>
              </Card>

              {/* That day's transactions. */}
              {day.txns.map((t) => (
                <Card key={t.id} style={styles.txnCard} mode="contained">
                  <Card.Content style={styles.txnContent}>
                    <View style={styles.txnLeft}>
                      <Text style={styles.txnTitle}>{t.description}</Text>
                      <Text style={styles.txnSub}>
                        {formatDate(t.occurred_on)} · {t.status}
                      </Text>
                    </View>
                    <Text style={styles.txnAmount}>
                      {t.is_income ? '+' : '-'}${Number(t.amount).toFixed(2)}
                    </Text>
                  </Card.Content>
                </Card>
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.green },
  header: {
    backgroundColor: colors.greenCard,
    paddingTop: 44,
    paddingBottom: 10,
    paddingHorizontal: 16,
  },
  headerTitle: { color: colors.cream, fontSize: 20, fontWeight: '600' },
  spinner: { marginTop: 32 },
  scroll: { padding: 16 },
  budgetCard: {
    backgroundColor: colors.green,
    borderLeftWidth: 3,
    borderLeftColor: colors.gold,
    marginTop: 12,
    marginBottom: 6,
  },
  budgetContent: { paddingVertical: 8 },
  budgetLabel: { color: colors.gold, fontSize: 15, fontWeight: '700' },
  budgetDate: { color: colors.mint, fontSize: 12, marginTop: 2 },
  txnCard: {
    backgroundColor: colors.greenCard,
    marginBottom: 8,
  },
  txnContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  txnLeft: { flex: 1 },
  txnTitle: { color: colors.cream, fontSize: 16 },
  txnSub: { color: colors.mint, fontSize: 12, marginTop: 2 },
  txnAmount: { color: colors.cream, fontSize: 16, marginLeft: 12 },
});
