import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, TextInput } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '../../../../supabaseClient';

export default function SettingsScreen() {
  const theme = useTheme();
  const { session } = useAuth();
  const myId = session?.user.id;

  const [displayName, setDisplayName] = useState('');
  const [originalDisplayName, setOriginalDisplayName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (!myId) return;
      let cancelled = false;
      setIsLoading(true);

      supabase
        .from('profiles')
        .select('display_name')
        .eq('id', myId)
        .single()
        .then(({ data }) => {
          if (cancelled) return;
          setDisplayName(data?.display_name ?? '');
          setOriginalDisplayName(data?.display_name ?? '');
          setIsLoading(false);
        });

      return () => {
        cancelled = true;
      };
    }, [myId])
  );

  const handleSave = async () => {
    if (!myId) return;
    const trimmed = displayName.trim();

    setError('');
    setMessage('');

    if (!trimmed) {
      setError('Full name cannot be empty.');
      return;
    }

    if (trimmed === originalDisplayName) {
      setMessage('No change made.');
      return;
    }

    setIsSaving(true);
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ display_name: trimmed })
      .eq('id', myId);
    setIsSaving(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }
    setDisplayName(trimmed);
    setOriginalDisplayName(trimmed);
    setMessage('Full name updated.');
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText themeColor="textSecondary" style={styles.label}>
        Full Name
      </ThemedText>

      <ThemedView type="backgroundElement" style={styles.inputWrapper}>
        <TextInput
          style={[styles.input, { color: theme.text }]}
          placeholderTextColor={theme.textSecondary}
          value={displayName}
          editable={!isLoading}
          onChangeText={(text) => {
            setDisplayName(text);
            setError('');
            setMessage('');
          }}
        />
      </ThemedView>

      {error ? (
        <ThemedText themeColor="textSecondary" style={styles.message}>
          {error}
        </ThemedText>
      ) : null}

      {message ? (
        <ThemedText themeColor="textSecondary" style={styles.message}>
          {message}
        </ThemedText>
      ) : null}

      <Pressable
        disabled={isSaving || isLoading}
        onPress={handleSave}
        style={({ pressed }) => [styles.saveButtonWrapper, pressed && styles.pressed]}>
        <ThemedView
          type="backgroundElement"
          style={[styles.saveButton, isSaving && styles.saveButtonActive]}>
          <ThemedText style={isSaving && styles.saveButtonTextActive}>
            {isSaving ? 'Saving' : 'Save'}
          </ThemedText>
        </ThemedView>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: Spacing.four,
  },
  label: {
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  inputWrapper: {
    borderRadius: Spacing.three,
  },
  input: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    fontSize: 16,
  },
  message: {
    textAlign: 'center',
    marginTop: Spacing.three,
  },
  saveButtonWrapper: {
    marginTop: Spacing.four,
    alignSelf: 'center',
  },
  saveButton: {
    alignItems: 'center',
    width: 200,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.three,
  },
  saveButtonActive: {
    backgroundColor: '#173F2E',
  },
  saveButtonTextActive: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
});
