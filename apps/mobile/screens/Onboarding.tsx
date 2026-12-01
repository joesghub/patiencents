// Onboarding.tsx — shown once for a brand-new account (no income set yet). We ask
// for monthly income and default the next payday to the 1st of next month, so the
// budget has something to spread. After that it's the normal + Add loop.
import { useState } from 'react';
import { StyleSheet, View, Image } from 'react-native';
import { Text, TextInput, Button, HelperText } from 'react-native-paper';
import { supabase } from '../lib/supabase';
import { colors } from '../lib/theme';
import { MAX_AMOUNT } from '../lib/limits';

function firstOfNextMonth(): string {
  const d = new Date();
  const year = d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
  const month = d.getMonth() === 11 ? 1 : d.getMonth() + 2; // next month, 1-based
  return `${year}-${String(month).padStart(2, '0')}-01`;
}

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [income, setIncome] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    const value = Number(income);
    // Bound income at both ends (PT-03): > 0 and <= MAX_AMOUNT.
    if (!income || isNaN(value) || value <= 0 || value > MAX_AMOUNT)
      return setError(`Enter a monthly income between 0 and ${MAX_AMOUNT.toLocaleString()}.`);

    setSaving(true);
    setError('');
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      return setError('You are not signed in.');
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ monthly_income: value, next_payday: firstOfNextMonth() })
      .eq('id', user.id);

    setSaving(false);
    if (updateError) return setError(updateError.message);
    onDone(); // reloads the app with a real budget
  }

  return (
    <View style={styles.container}>
      <Image source={require('../assets/icon.png')} style={styles.logo} />
      <Text variant="headlineSmall" style={styles.title}>
        Welcome to Patiencents
      </Text>
      <Text style={styles.sub}>
        What's your monthly income? We'll spread it into a daily budget until payday.
      </Text>
      <TextInput
        label="Monthly income"
        value={income}
        onChangeText={setIncome}
        keyboardType="decimal-pad"
        left={<TextInput.Affix text="$" />}
        style={styles.input}
      />
      {error ? (
        <HelperText type="error" visible>
          {error}
        </HelperText>
      ) : null}
      <Button mode="contained" onPress={save} loading={saving} disabled={saving} style={styles.button}>
        Get started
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
  title: { textAlign: 'center', color: colors.cream, marginBottom: 8 },
  sub: { textAlign: 'center', color: colors.mint, marginBottom: 20 },
  input: { marginBottom: 8 },
  button: { marginTop: 8 },
});
