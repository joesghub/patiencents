import { StyleSheet, View } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

// `session` is passed in from App.tsx — it's the logged-in user's session.
export default function Home({ session }: { session: Session }) {
  return (
    <View style={styles.container}>
      <Text variant="headlineMedium" style={styles.title}>
        You're in 🌱
      </Text>
      <Text variant="bodyMedium" style={styles.sub}>
        Signed in as {session.user.email}
      </Text>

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
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#E6F4FE',
  },
  title: {
    color: '#1B4965',
    marginBottom: 8,
  },
  sub: {
    color: '#1B4965',
    marginBottom: 24,
  },
  button: {
    minWidth: 160,
  },
});
