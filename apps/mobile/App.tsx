import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet, Pressable } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider, Text, Button } from 'react-native-paper';
import { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import SignIn from './screens/SignIn';
import Home from './screens/Home';
import Transactions from './screens/Transactions';
import Savings from './screens/Savings';
import Wishlist from './screens/Wishlist';
import AddTransaction from './screens/AddTransaction';
import Onboarding from './screens/Onboarding';
import { patiencentsTheme, colors } from './lib/theme';
import { useBudgetData } from './lib/useBudgetData';

// Which screen the signed-in user is on (our lightweight router, ADR-0009).
type Screen = 'home' | 'transactions' | 'savings' | 'wishlist';

const TABS: { key: Screen; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'transactions', label: 'Transactions' },
  { key: 'savings', label: 'Savings' },
  { key: 'wishlist', label: 'Wishlist' },
];

function TabBar({ screen, onChange }: { screen: Screen; onChange: (s: Screen) => void }) {
  return (
    <View style={styles.tabBar}>
      {TABS.map((tab) => (
        <Pressable key={tab.key} style={styles.tab} onPress={() => onChange(tab.key)}>
          <Text style={[styles.tabLabel, screen === tab.key && styles.tabLabelActive]}>
            {tab.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// Rendered once signed in. Fetches data ONCE and shows the active tab's screen.
// The floating "+ Add" logs a transaction (hidden on Wishlist, which has its own add).
function Main() {
  const data = useBudgetData();
  const [screen, setScreen] = useState<Screen>('home');
  const [addVisible, setAddVisible] = useState(false);

  // New account with no income yet → one-time onboarding before the tabs.
  if (!data.loading && data.needsOnboarding) {
    return <Onboarding onDone={data.reload} />;
  }

  return (
    <View style={styles.flex}>
      <View style={styles.flex}>
        {screen === 'home' && (
          <Home
            data={data}
            onOpenTransactions={() => setScreen('transactions')}
            onOpenSavings={() => setScreen('savings')}
          />
        )}
        {screen === 'transactions' && <Transactions data={data} />}
        {screen === 'savings' && <Savings data={data} />}
        {screen === 'wishlist' && <Wishlist data={data} />}
      </View>

      {screen !== 'wishlist' && (
        <Button mode="contained" onPress={() => setAddVisible(true)} style={styles.addButton}>
          + Add
        </Button>
      )}

      <TabBar screen={screen} onChange={setScreen} />

      <AddTransaction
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

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <SafeAreaProvider>
      <PaperProvider theme={patiencentsTheme}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" />
          </View>
        ) : session ? (
          <Main />
        ) : (
          <SignIn />
        )}
        <StatusBar style="light" />
      </PaperProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.green,
  },
  addButton: {
    position: 'absolute',
    right: 16,
    bottom: 74,
    borderRadius: 24,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.greenCard,
    borderTopWidth: 1,
    borderTopColor: colors.gold,
    paddingBottom: 10,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabLabel: { color: colors.mint, fontSize: 12 },
  tabLabelActive: { color: colors.gold, fontWeight: '700' },
});
