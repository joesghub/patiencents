// Savings.tsx — one card per day: that day's savings = budget − spent. Settled
// days are solid; still-settling days are outlined and labelled "Incoming".
import { StyleSheet, View, ScrollView } from 'react-native';
import { Text, Card, ActivityIndicator } from 'react-native-paper';
import { colors } from '../lib/theme';
import { formatDate } from '../lib/format';
import { BudgetData } from '../lib/useBudgetData';

type Props = { data: BudgetData };

export default function Savings({ data }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Savings</Text>
        {!data.loading && (
          <Text style={styles.headerSub}>
            ${data.potConfirmed.toFixed(2)} saved · ${data.projectedPot.toFixed(2)} projected
          </Text>
        )}
      </View>

      {data.loading ? (
        <ActivityIndicator style={styles.spinner} />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {data.savingsDays.map((d) => (
            <Card
              key={d.day}
              mode={d.settled ? 'contained' : 'outlined'}
              style={[styles.card, d.settled ? styles.settled : styles.incoming]}
            >
              <Card.Content style={styles.content}>
                <View style={styles.left}>
                  <Text style={styles.date}>{formatDate(d.day)}</Text>
                  <Text style={styles.math}>
                    ${d.budget.toFixed(2)} − ${d.spent.toFixed(2)}
                  </Text>
                  {!d.settled && (
                    <Text style={styles.clears}>
                      incoming · clears {d.lands ? formatDate(d.lands) : 'soon'}
                    </Text>
                  )}
                </View>
                <Text style={[styles.amount, d.settled ? styles.amountSettled : styles.amountIncoming]}>
                  +${d.amount.toFixed(2)}
                </Text>
              </Card.Content>
            </Card>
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
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  headerTitle: { color: colors.cream, fontSize: 20, fontWeight: '600' },
  headerSub: { color: colors.mint, fontSize: 13, marginTop: 4 },
  spinner: { marginTop: 32 },
  scroll: { padding: 16 },
  card: { marginBottom: 10 },
  settled: { backgroundColor: colors.greenCard },
  incoming: { backgroundColor: 'transparent', borderColor: colors.mint, borderStyle: 'dashed' },
  content: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  left: { flex: 1 },
  date: { color: colors.cream, fontSize: 16, fontWeight: '600' },
  math: { color: colors.mint, fontSize: 13, marginTop: 2 },
  clears: { color: colors.creamDim, fontSize: 12, marginTop: 2 },
  amount: { fontSize: 22, fontWeight: '700', marginLeft: 12 },
  amountSettled: { color: colors.gold },
  amountIncoming: { color: colors.mint },
});
