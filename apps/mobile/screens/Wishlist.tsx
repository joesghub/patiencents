// Wishlist.tsx — things the user is saving toward, each with a live Buy Day
// projected from the pot + saving pace (ADR-0007). Add items with the header button.
import { useState } from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import { Text, Card, Button, ActivityIndicator } from 'react-native-paper';
import { colors } from '../lib/theme';
import { formatDate } from '../lib/format';
import { BudgetData } from '../lib/useBudgetData';
import { projectBuyDay } from '../lib/buyday';
import AddWishlistItem from './AddWishlistItem';

type Props = { data: BudgetData };

export default function Wishlist({ data }: Props) {
  const [addVisible, setAddVisible] = useState(false);

  // Turn a price into a Buy Day line, projecting against the pot + saving pace.
  function buyDay(price: number): { text: string; color: string } {
    const p = projectBuyDay(price, data.potConfirmed, data.savingsRate);
    if (p.state === 'affordable') return { text: 'Ready to buy 🎉', color: colors.gold };
    if (p.state === 'no_rate') return { text: 'Add to your pot to see a Buy Day', color: colors.creamDim };
    return { text: `Buy Day ~ ${formatDate(p.date)}  ·  ${p.daysToGo}d`, color: colors.mint };
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Wishlist</Text>
        <Button mode="text" onPress={() => setAddVisible(true)} textColor={colors.gold} compact>
          + Add item
        </Button>
      </View>

      {data.loading ? (
        <ActivityIndicator style={styles.spinner} />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {data.wishlist.length === 0 && (
            <Text style={styles.empty}>Nothing saved yet. Add something you're working toward.</Text>
          )}
          {data.wishlist.map((item) => {
            const bd = buyDay(Number(item.price));
            return (
              <Card key={item.id} style={styles.card} mode="contained">
                <Card.Content style={styles.content}>
                  <View style={styles.left}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Text style={[styles.buyday, { color: bd.color }]}>{bd.text}</Text>
                  </View>
                  <Text style={styles.price}>${Number(item.price).toFixed(2)}</Text>
                </Card.Content>
              </Card>
            );
          })}
        </ScrollView>
      )}

      <AddWishlistItem
        visible={addVisible}
        onDismiss={() => setAddVisible(false)}
        onAdded={() => {
          setAddVisible(false);
          data.reload();
        }}
      />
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { color: colors.cream, fontSize: 20, fontWeight: '600' },
  spinner: { marginTop: 32 },
  scroll: { padding: 16 },
  empty: { color: colors.creamDim, textAlign: 'center', marginTop: 24 },
  card: { backgroundColor: colors.greenCard, marginBottom: 10 },
  content: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  left: { flex: 1 },
  name: { color: colors.cream, fontSize: 16 },
  buyday: { fontSize: 13, marginTop: 3 },
  price: { color: colors.gold, fontSize: 18, fontWeight: '700', marginLeft: 12 },
});
