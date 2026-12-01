// AddTransaction.tsx — a dialog form that INSERTS a transaction into Supabase.
// This is the app's first write path: RLS requires user_id = the logged-in user,
// so we attach it explicitly. On success we call onAdded() to refresh the data.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Portal,
  Dialog,
  TextInput,
  Button,
  SegmentedButtons,
  Switch,
  Text,
  HelperText,
} from 'react-native-paper';
import { supabase } from '../lib/supabase';
import { colors } from '../lib/theme';
import { MAX_AMOUNT, MAX_TEXT_LEN } from '../lib/limits';

type Props = { visible: boolean; onDismiss: () => void; onAdded: () => void };

function todayISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export default function AddTransaction({ visible, onDismiss, onAdded }: Props) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [bucket, setBucket] = useState('essentials');
  const [isIncome, setIsIncome] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function reset() {
    setDescription('');
    setAmount('');
    setBucket('essentials');
    setIsIncome(false);
    setError('');
  }

  async function save() {
    const amt = Number(amount);
    if (!description.trim()) return setError('Add a description.');
    // Cap the description length (PT-04): block multi-MB strings, not just empty ones.
    if (description.trim().length > MAX_TEXT_LEN)
      return setError(`Keep the description under ${MAX_TEXT_LEN} characters.`);
    // Bound the amount at BOTH ends (PT-03): > 0 and <= MAX_AMOUNT. The old check had
    // no ceiling, so a 10-billion amount passed and corrupted the budget math.
    if (!amount || isNaN(amt) || amt <= 0 || amt > MAX_AMOUNT)
      return setError(`Enter an amount between 0 and ${MAX_AMOUNT.toLocaleString()}.`);

    setSaving(true);
    setError('');

    // RLS needs the row's user_id to equal the signed-in user.
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      return setError('You are not signed in.');
    }

    const { error: insertError } = await supabase.from('transactions').insert({
      user_id: user.id,
      occurred_on: todayISO(),
      description: description.trim(),
      amount: amt,
      bucket,
      is_income: isIncome,
      status: 'confirmed', // a transaction you log yourself is already real
    });

    setSaving(false);
    if (insertError) return setError(insertError.message);

    reset();
    onAdded(); // tell the app to refresh + close
  }

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss} style={styles.dialog}>
        <Dialog.Title style={styles.title}>Add transaction</Dialog.Title>
        <Dialog.Content>
          <TextInput
            label="Description"
            value={description}
            onChangeText={setDescription}
            maxLength={MAX_TEXT_LEN}
            style={styles.input}
          />
          <TextInput
            label="Amount"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            left={<TextInput.Affix text="$" />}
            style={styles.input}
          />
          <Text style={styles.label}>Bucket</Text>
          <SegmentedButtons
            value={bucket}
            onValueChange={setBucket}
            buttons={[
              { value: 'bills', label: 'Bills' },
              { value: 'essentials', label: 'Essentials' },
              { value: 'usuals', label: 'Usuals' },
            ]}
          />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>This is income</Text>
            <Switch value={isIncome} onValueChange={setIsIncome} />
          </View>
          {error ? (
            <HelperText type="error" visible>
              {error}
            </HelperText>
          ) : null}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss} textColor={colors.mint}>
            Cancel
          </Button>
          <Button mode="contained" onPress={save} loading={saving} disabled={saving}>
            Add
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: { backgroundColor: colors.greenCard },
  title: { color: colors.cream },
  input: { marginBottom: 10, backgroundColor: 'transparent' },
  label: { color: colors.mint, marginTop: 4, marginBottom: 6 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  switchLabel: { color: colors.cream },
});
