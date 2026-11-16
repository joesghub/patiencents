import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';
import { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import SignIn from './screens/SignIn';
import Home from './screens/Home';
import { patiencentsTheme, colors } from './lib/theme';

export default function App() {
  // Who is logged in (null = nobody). null while we're still checking.
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. On startup, ask Supabase if there's already a saved session.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    // 2. Then listen for changes (sign in / sign out) and update state.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    // 3. Stop listening when the app closes.
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <SafeAreaProvider>
      {/* Pin our brand LIGHT theme so cards stay light (even in OS dark mode)
          and Paper's components use Patiencents blue, not Material purple. */}
      <PaperProvider theme={patiencentsTheme}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" />
          </View>
        ) : session ? (
          <Home session={session} />
        ) : (
          <SignIn />
        )}
        <StatusBar style="auto" />
      </PaperProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.green,
  },
});
