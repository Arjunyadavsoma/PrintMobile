/**
 * Forgot password: requests a reset email. The flow never reveals whether
 * an account exists (server contract), so the confirmation message is the
 * same for known and unknown addresses.
 */
import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Button, Screen, Text, TextInput, TopAppBar, useTheme} from '../../design-system';
import {validateEmail} from '../../core/validation';
import {useSessionStore} from '../../stores/session';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AuthStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen({navigation}: Props) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [emailIssue, setEmailIssue] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const requestPasswordReset = useSessionStore(s => s.requestPasswordReset);
  const error = useSessionStore(s => s.error);
  const [pending, setPending] = useState(false);

  const submit = async () => {
    const issue = validateEmail(email);
    setEmailIssue(issue);
    if (issue !== null) {
      return;
    }
    setPending(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch {
      // Errors surface from the store (banner below).
    } finally {
      setPending(false);
    }
  };

  return (
    <Screen keyboardShouldAvoid>
      <TopAppBar title="Reset password" onBack={() => navigation.goBack()} />
      <View style={styles.header}>
        <Text variant="heading">Forgot your password?</Text>
        <Text variant="body" color="secondary" style={styles.subtitle}>
          Enter your account email and we will send reset instructions.
        </Text>
      </View>
      {sent ? (
        <View style={[styles.banner, {backgroundColor: theme.palette.semantic.successSoft}]}>
          <Text variant="caption" style={{color: theme.palette.semantic.success}}>
            If an account exists for {email.trim()}, a password reset message is on its way. Check your inbox and spam folder.
          </Text>
        </View>
      ) : null}
      {!sent && error ? (
        <View style={[styles.banner, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
          <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
            {error.message}
          </Text>
        </View>
      ) : null}
      {!sent ? (
        <>
          <TextInput
            label="Email"
            value={email}
            onChangeText={text => {
              setEmail(text);
              setEmailIssue(null);
            }}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoComplete="email"
            error={emailIssue}
          />
          <Button label="Send reset instructions" onPress={submit} loading={pending} disabled={email.trim() === ''} />
        </>
      ) : (
        <Button label="Back to sign in" variant="secondary" onPress={() => navigation.goBack()} />
      )}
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
});
