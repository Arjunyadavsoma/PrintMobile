/**
 * Password reset — the REAL SaaS contract (Phase 14.3):
 * `POST /api/v1/auth/forgot-password` (anti-enumeration: always ok) then
 * `POST /api/v1/auth/reset-password` {token, newPassword}. The reset link
 * arrives by email; the token can also be entered here directly.
 */
import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
  Screen,
  Text,
  TextInput,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {validateEmail, validatePassword} from '../../core/validation';
import {useSessionStore} from '../../stores/session';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AuthStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen({navigation}: Props) {
  const theme = useTheme();
  const requestPasswordReset = useSessionStore(s => s.requestPasswordReset);
  const resetPassword = useSessionStore(s => s.resetPassword);
  const [email, setEmail] = useState('');
  const [emailIssue, setEmailIssue] = useState<string | null>(null);
  const [requested, setRequested] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const request = async () => {
    const issue = validateEmail(email);
    setEmailIssue(issue);
    if (issue !== null) {
      return;
    }
    setPending(true);
    try {
      await requestPasswordReset(email.trim());
      setRequested(true);
    } catch {
      // The SaaS never reveals whether the account exists.
      setRequested(true);
    } finally {
      setPending(false);
    }
  };

  const reset = async () => {
    const issue = validatePassword(newPassword);
    if (issue !== null || resetToken.trim() === '') {
      setResetError(issue ?? 'Enter the reset token from your email.');
      return;
    }
    setResetError(null);
    setPending(true);
    try {
      await resetPassword(resetToken.trim(), newPassword);
      navigation.goBack();
    } catch (e) {
      setResetError(String((e as Error).message ?? e));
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
          {requested
            ? 'If an account exists for that email, a reset link was sent. Paste the token from the link here.'
            : 'Enter your account email and we will send reset instructions.'}
        </Text>
      </View>
      {!requested ? (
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
          <Button label="Send reset instructions" onPress={request} loading={pending} disabled={email.trim() === ''} />
        </>
      ) : (
        <>
          <TextInput
            label="Reset token"
            value={resetToken}
            onChangeText={setResetToken}
            placeholder="Paste the token from the email link"
            autoCapitalize="none"
          />
          <TextInput
            label="New password"
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="At least 8 characters"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />
          {resetError ? (
            <Card elevation="none" style={[styles.errorCard, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
              <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
                {resetError}
              </Text>
            </Card>
          ) : null}
          <Button label="Set new password" onPress={reset} loading={pending} />
        </>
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
  errorCard: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
});
