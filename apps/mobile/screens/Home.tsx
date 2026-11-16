// Home.tsx — the animated summary screen. Two big numbers (Today's Budget and
// Patience Pot) that count up on load; tapping a card navigates to its detail.
import { useEffect, useRef } from 'react';
import { StyleSheet, View, Animated, Image } from 'react-native';
import { Text, Button, Card, ActivityIndicator } from 'react-native-paper';
import { supabase } from '../lib/supabase';
import { colors } from '../lib/theme';
import { BudgetData } from '../lib/useBudgetData';
import { useCountUp } from '../lib/useCountUp';

type Props = {
  data: BudgetData;
  onOpenTransactions: () => void;
  onOpenSavings: () => void;
};

export default function Home({ data, onOpenTransactions, onOpenSavings }: Props) {
  // The big numbers roll up from 0 each time the screen mounts.
  const budget = useCountUp(data.budget);
  const pot = useCountUp(data.potConfirmed);
  const incomingTotal = data.projectedPot - data.potConfirmed;

  // Fade + slide the whole screen in on mount (JS driver — works on web).
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 500, useNativeDriver: false }).start();
  }, [anim]);
  const slide = anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });

  if (data.loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.View style={{ opacity: anim, transform: [{ translateY: slide }] }}>
        <Image source={require('../assets/icon.png')} style={styles.logo} />
        <Text style={styles.tagline}>Patience pays.</Text>

        <Card style={styles.card} onPress={onOpenTransactions} mode="elevated">
          <Card.Content style={styles.cardContent}>
            <Text style={styles.label}>Today's Budget</Text>
            <Text style={styles.big}>${budget.toFixed(2)}</Text>
            <Text style={styles.hint}>tap for transactions ›</Text>
          </Card.Content>
        </Card>

        <Card style={styles.card} onPress={onOpenSavings} mode="elevated">
          <Card.Content style={styles.cardContent}>
            <Text style={styles.label}>Patience Pot</Text>
            <Text style={styles.big}>${pot.toFixed(2)}</Text>
            <Text style={styles.hint}>
              {incomingTotal > 0 ? `+$${incomingTotal.toFixed(2)} incoming · ` : ''}tap for savings ›
            </Text>
          </Card.Content>
        </Card>
      </Animated.View>

      <Button
        mode="outlined"
        onPress={() => supabase.auth.signOut()}
        style={styles.button}
      >
        Sign out
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 24,
    backgroundColor: colors.green,
  },
  centered: { alignItems: 'center' },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 20,
    alignSelf: 'center',
    marginBottom: 10,
  },
  tagline: {
    textAlign: 'center',
    color: colors.mint,
    fontStyle: 'italic',
    fontSize: 18,
    marginBottom: 20,
  },
  card: {
    marginBottom: 16,
    backgroundColor: colors.greenCard,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  cardContent: { alignItems: 'center', paddingVertical: 20 },
  label: { color: colors.mint, fontSize: 16 },
  big: {
    color: colors.gold,
    fontSize: 52,
    fontWeight: '700',
    marginVertical: 6,
  },
  hint: { color: colors.creamDim, fontSize: 13 },
  button: {
    alignSelf: 'center',
    minWidth: 160,
    marginTop: 24,
  },
});
