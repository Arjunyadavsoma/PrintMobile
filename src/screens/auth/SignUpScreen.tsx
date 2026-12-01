/**
 * Sign-up: name, email and password with client-side validation; all
 * authority (uniqueness, strength policy) remains server-side.
 */
import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Button, PasswordInput, Screen, Text, TextInput, TopAppBar, useTheme} from '../../design-system';
import {validateEmail, validateName, validatePassword} from '../../core/validation';
import {useSessionStore} from '../../stores/session';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AuthStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;

export function SignUpScreen({navigation}: Props) {
  const theme = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [issues, setIssues] = useState<{name?: string; email?: string; password?: string}>({});
  const signUp = useSessionStore(s => s.signUp);
  const pending = useSessionStore(s => s.pending);
  const error = useSessionStore(s => s.error);

  const canSubmit = name.trim() !== '' && email.trim() !== '' && password !== '' && !pending;

  const submit = async () => {
    const nextIssues = {
      name: validateName(name) ?? undefined,
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
    };
    setIssues(nextIssues);
    if (nextIssues.name || nextIssues.email || nextIssues.password || !canSubmit) {
      return;
    }
    try {
      await signUp({name: name.trim(), email: email.trim(), password});
    } catch {
      // Failure state is surfaced from the store (banner below).
    }
  };

  return (
    <Screen keyboardShouldAvoid>
      <TopAppBar title="Create account" onBack={() => navigation.goBack()} />
      <View style={styles.header}>
        <Text variant="heading">Join Printelyx</Text>
        <Text variant="body" color="secondary" style={styles.subtitle}>
          One account to order prints at every shop.
        </Text>
      </View>
      {error ? (
        <View style={[styles.banner, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
          <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
            {error.message}
          </Text>
        </View>
      ) : null}
      <TextInput
        label="Full name"
        value={name}
        onChangeText={text => {
          setName(text);
          setIssues(prev => ({...prev, name: undefined}));
        }}
        placeholder="Arjun Yadav"
        autoComplete="name"
        error={issues.name ?? null}
      />
      <TextInput
        label="Email"
        value={email}
        onChangeText={text => {
          setEmail(text);
          setIssues(prev => ({...prev, email: undefined}));
        }}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoComplete="email"
        error={issues.email ?? null}
      />
      <PasswordInput
        label="Password"
        value={password}
        onChangeText={text => {
          setPassword(text);
          setIssues(prev => ({...prev, password: undefined}));
        }}
        placeholder="At least 8 characters"
        error={issues.password ?? null}
      />
      <Button label="Create account" onPress={submit} disabled={!canSubmit} loading={pending} />
      <View style={styles.signInRow}>
        <Text variant="caption" color="secondary">
          Already have an account?{' '}
        </Text>
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back to sign in">
          <Text variant="caption" weight="600" style={{color: theme.palette.brand.primary}}>
            Sign in
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginVertical: 24,
  },
  subtitle: {
    marginTop: 8,
  },
  banner: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  signInRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    marginTop: 32,
  },
});
