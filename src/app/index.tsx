import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '../../supabaseClient';

type Mode = 'signIn' | 'signUp';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Index() {
  const theme = useTheme();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [signUpMessage, setSignUpMessage] = useState('');
  const [signUpError, setSignUpError] = useState('');
  const [signInError, setSignInError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [usernameError, setUsernameError] = useState('');

  const switchMode = (next: Mode) => {
    setMode(next);
    setSignUpMessage('');
    setSignUpError('');
    setSignInError('');
    setEmailError('');
    setUsernameError('');
  };

  const handleSignUp = async () => {
    const trimmedEmail = email.trim();
    const trimmedUsername = username.trim().toLowerCase();

    setSignUpError('');
    setEmailError('');
    setUsernameError('');

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setSignUpMessage('');

    const { data: existingUsername } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', trimmedUsername)
      .maybeSingle();

    if (existingUsername) {
      setLoading(false);
      setUsernameError('Username already in use.');
      return;
    }

    const { error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: { data: { username: trimmedUsername, display_name: displayName } },
    });
    setLoading(false);
    if (error) {
      if (error.message === 'User already registered') {
        setEmailError('Email address already in use.');
      } else {
        setSignUpError(error.message);
      }
      return;
    }
    setSignUpMessage('Check your email to confirm your account.');
  };

  const handleSignIn = async () => {
    const identifier = email.trim();
    setLoading(true);
    setSignInError('');

    let emailToUse = identifier;

    if (!EMAIL_REGEX.test(identifier)) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('email')
        .ilike('username', identifier)
        .maybeSingle();

      if (!profile?.email) {
        setLoading(false);
        setSignInError('No account found with that username.');
        return;
      }

      emailToUse = profile.email;
    }

    const { error } = await supabase.auth.signInWithPassword({ email: emailToUse, password });
    setLoading(false);
    if (error) setSignInError(error.message);
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Image
            source={require('../../assets/images/Butterflyr_Logo.png')}
            style={styles.logo}
          />

          <ThemedText type="subtitle" style={styles.title}>
            Butterflyr
          </ThemedText>

          <View style={styles.tabBar}>
            <Pressable style={styles.tabButtonWrapper} onPress={() => switchMode('signIn')}>
              <ThemedView
                type="backgroundElement"
                style={[styles.tabButton, mode === 'signIn' && styles.tabButtonActive]}>
                <ThemedText style={mode === 'signIn' && styles.tabButtonTextActive}>Sign In</ThemedText>
              </ThemedView>
            </Pressable>

            <Pressable style={styles.tabButtonWrapper} onPress={() => switchMode('signUp')}>
              <ThemedView
                type="backgroundElement"
                style={[styles.tabButton, mode === 'signUp' && styles.tabButtonActive]}>
                <ThemedText style={mode === 'signUp' && styles.tabButtonTextActive}>Sign Up</ThemedText>
              </ThemedView>
            </Pressable>
          </View>

          <View style={styles.form}>
            <ThemedView type="backgroundElement" style={styles.inputWrapper}>
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder={mode === 'signIn' ? 'Email or Username' : 'Email'}
                placeholderTextColor={theme.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType={mode === 'signIn' ? 'default' : 'email-address'}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setSignInError('');
                  setSignUpError('');
                  setEmailError('');
                }}
              />
            </ThemedView>

            {mode === 'signUp' && emailError ? (
              <ThemedText themeColor="textSecondary" style={styles.message}>
                {emailError}
              </ThemedText>
            ) : null}

            <ThemedView type="backgroundElement" style={[styles.inputWrapper, styles.inputWrapperSpacing]}>
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="Password"
                placeholderTextColor={theme.textSecondary}
                secureTextEntry
                autoCapitalize="none"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setSignInError('');
                  setSignUpError('');
                }}
              />
            </ThemedView>

            {mode === 'signUp' && signUpMessage ? (
              <ThemedText themeColor="textSecondary" style={styles.message}>
                {signUpMessage}
              </ThemedText>
            ) : null}

            {mode === 'signUp' && signUpError ? (
              <ThemedText themeColor="textSecondary" style={styles.message}>
                {signUpError}
              </ThemedText>
            ) : null}

            {mode === 'signIn' && signInError ? (
              <ThemedText themeColor="textSecondary" style={styles.message}>
                {signInError}
              </ThemedText>
            ) : null}

            {mode === 'signUp' && (
              <>
                <ThemedView
                  type="backgroundElement"
                  style={[styles.inputWrapper, styles.inputWrapperSpacing]}>
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    placeholder="Username"
                    placeholderTextColor={theme.textSecondary}
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={username}
                    onChangeText={(text) => {
                      setUsername(text);
                      setSignUpError('');
                      setUsernameError('');
                    }}
                  />
                </ThemedView>

                {usernameError ? (
                  <ThemedText themeColor="textSecondary" style={styles.message}>
                    {usernameError}
                  </ThemedText>
                ) : null}

                <ThemedView
                  type="backgroundElement"
                  style={[styles.inputWrapper, styles.inputWrapperSpacing]}>
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    placeholder="Full Name"
                    placeholderTextColor={theme.textSecondary}
                    value={displayName}
                    onChangeText={setDisplayName}
                  />
                </ThemedView>
              </>
            )}

            <Pressable
              disabled={loading}
              onPress={mode === 'signIn' ? handleSignIn : handleSignUp}
              style={({ pressed }) => [styles.submitButtonWrapper, pressed && styles.pressed]}>
              <ThemedView type="backgroundElement" style={styles.submitButton}>
                <ThemedText>{mode === 'signIn' ? 'Sign In' : 'Sign Up'}</ThemedText>
              </ThemedView>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.six,
  },
  logo: {
    width: 120,
    height: 120,
    alignSelf: 'center',
    borderRadius: Spacing.three,
    marginBottom: Spacing.four,
  },
  title: {
    textAlign: 'center',
    marginBottom: Spacing.six,
  },
  tabBar: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tabButtonWrapper: {
    flex: 1,
  },
  tabButton: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  tabButtonActive: {
    backgroundColor: '#173F2E',
  },
  tabButtonTextActive: {
    color: '#FFFFFF',
  },
  form: {
    marginTop: Spacing.four,
  },
  inputWrapper: {
    borderRadius: Spacing.three,
  },
  inputWrapperSpacing: {
    marginTop: Spacing.two,
  },
  input: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    fontSize: 16,
  },
  submitButtonWrapper: {
    marginTop: Spacing.four,
  },
  submitButton: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  message: {
    marginTop: Spacing.three,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
