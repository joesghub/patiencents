// AddWishlistItem.tsx — a dialog that inserts a wishlist item into Supabase.
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Portal, Dialog, TextInput, Button, HelperText } from 'react-native-paper';
import { supabase } from '../lib/supabase';
import { colors } from '../lib/theme';
import { MAX_AMOUNT, MAX_TEXT_LEN } from '../lib/limits';

type Props = { visible: boolean; onDismiss: () => void; onAdded: () => void };

export default function AddWishlistItem({ visible, onDismiss, onAdded }: Props) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    const p = Number(price);
    if (!name.trim()) return setError('Add a name.');
    // Cap the name length (PT-04).
    if (name.trim().length > MAX_TEXT_LEN)
      return setError(`Keep the name under ${MAX_TEXT_LEN} characters.`);
    // Bound the price at both ends (PT-03): > 0 and <= MAX_AMOUNT.
    if (!price || isNaN(p) || p <= 0 || p > MAX_AMOUNT)
      return setError(`Enter a price between 0 and ${MAX_AMOUNT.toLocaleString()}.`);

    setSaving(true);
    setError('');
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      return setError('You are not signed in.');
    }

    const { error: insertError } = await supabase
      .from('wishlist_items')
      .insert({ user_id: user.id, name: name.trim(), price: p });

    setSaving(false);
    if (insertError) return setError(insertError.message);

    setName('');
    setPrice('');
    onAdded();
  }

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss} style={styles.dialog}>
        <Dialog.Title style={styles.title}>Add wishlist item</Dialog.Title>
        <Dialog.Content>
          <TextInput
            label="Name"
            value={name}
            onChangeText={setName}
            maxLength={MAX_TEXT_LEN}
            style={styles.input}
          />
          <TextInput
            label="Price"
            value={price}
            onChangeText={setPrice}
            keyboardType="decimal-pad"
            left={<TextInput.Affix text="$" />}
            style={styles.input}
          />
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
});
