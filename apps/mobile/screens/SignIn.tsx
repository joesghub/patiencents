// SignIn.tsx — sign in OR create an account. New accounts get their own isolated
// data (RLS keys on the user id), so classmates never collide with each other.
import { useState } from 'react';
import { StyleSheet, View, Image } from 'react-native';
import { TextInput, Button, Text, HelperText } from 'react-native-paper';
import { supabase } from '../lib/supabase';
import { colors } from '../lib/theme';

export default function SignIn() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    setError('');
    setNotice('');

    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      // On success, App.tsx's onAuthStateChange swaps to the app automatically.
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) setError(error.message);
      else if (!data.session) {
        // No session back = email confirmation is on in Supabase.
        setNotice('Account created. Check your email to confirm, then log in.');
      }
    }
    setLoading(false);
  }

  return (
    <View style={styles.container}>
      <Image source={require('../assets/icon.png')} style={styles.logo} />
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
      {notice ? (
        <HelperText type="info" visible>
          {notice}
        </HelperText>
      ) : null}

      <Button mode="contained" onPress={submit} loading={loading} disabled={loading} style={styles.button}>
        {mode === 'signin' ? 'Log in' : 'Create account'}
      </Button>
      <Button
        mode="text"
        textColor={colors.mint}
        onPress={() => {
          setMode(mode === 'signin' ? 'signup' : 'signin');
          setError('');
          setNotice('');
        }}
      >
        {mode === 'signin' ? 'New here? Create an account' : 'Have an account? Log in'}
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
  logo: { width: 84, height: 84, borderRadius: 20, alignSelf: 'center', marginBottom: 16 },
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
