import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { TextInput, Button, Text, HelperText } from 'react-native-paper';
import { supabase } from '../lib/supabase';
import { colors } from '../lib/theme';

export default function SignIn() {
  // Form state: one piece of state per field, plus error + loading flags.
  const [email, setEmail] = useState('demo@patiencents.test');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function signIn() {
    setLoading(true);
    setError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message); // show Supabase's message (e.g. "Invalid login credentials")
    }
    setLoading(false);
    // On success we do nothing here: App.tsx's onAuthStateChange sees the new
    // session and swaps this screen for Home automatically.
  }

  return (
    <View style={styles.container}>
      <Text variant="headlineMedium" style={styles.title}>
        Patiencents
      </Text>

      <TextInput
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
      />
      <TextInput
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
      />

      {error ? (
        <HelperText type="error" visible>
          {error}
        </HelperText>
      ) : null}

      <Button
        mode="contained"
        onPress={signIn}
        loading={loading}
        disabled={loading}
        style={styles.button}
      >
        Log in
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.green,
  },
  title: {
    textAlign: 'center',
    marginBottom: 24,
    color: colors.cream,
  },
  input: {
    marginBottom: 12,
  },
  button: {
    marginTop: 8,
  },
});
