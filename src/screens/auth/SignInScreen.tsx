/**
 * Sign-in: email/password against the backend, with honest handling of
 * every failure mode — invalid credentials, network errors, and the
 * unconfigured-server state.
 */
import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Button, PasswordInput, Screen, Text, TextInput, useTheme} from '../../design-system';
import {validateEmail} from '../../core/validation';
import {useSessionStore} from '../../stores/session';
import {useAppStore} from '../../stores/app';
import {ServerSettingsDialog} from './ServerSettingsDialog';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AuthStackParamList, RootStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList & RootStackParamList, 'SignIn'>;

export function SignInScreen({navigation}: Props) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailIssue, setEmailIssue] = useState<string | null>(null);
  const [serverDialogVisible, setServerDialogVisible] = useState(false);
  const signIn = useSessionStore(s => s.signIn);
  const pending = useSessionStore(s => s.pending);
  const error = useSessionStore(s => s.error);
  const apiConfigured = useAppStore(s => s.apiConfigured);

  const canSubmit = email.trim() !== '' && password !== '' && !pending;

  const submit = async () => {
    const issue = validateEmail(email);
    setEmailIssue(issue);
    if (issue !== null || !canSubmit) {
      return;
    }
    try {
      await signIn(email.trim(), password);
    } catch {
      // Failure state is surfaced from the store (banner below).
    }
  };

  const renderBanner = () => {
    if (error && error.kind === 'not_configured') {
      return (
        <View style={[styles.banner, {backgroundColor: theme.palette.brandFaint}]}>
          <Text variant="caption" color="secondary">
            No Printelyx server is configured yet. Connect to your Printelyx SaaS API to sign in.
          </Text>
        </View>
      );
    }
    if (error) {
      return (
        <View style={[styles.banner, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
          <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
            {error.message}
          </Text>
        </View>
      );
    }
    return null;
  };

  return (
    <Screen keyboardShouldAvoid>
      <View style={styles.header}>
        <Text variant="display">Shopkeeper sign in</Text>
        <Text variant="body" color="secondary" style={styles.subtitle}>
          For shop owners, staff and platform admins. Customers can order and track without signing in.
        </Text>
      </View>
      {!apiConfigured && !error ? (
        <View style={[styles.banner, {backgroundColor: theme.palette.brandFaint}]}>
          <Text variant="caption" color="secondary">
            No server connected yet — set the Printelyx API address to continue.
          </Text>
        </View>
      ) : null}
      {renderBanner()}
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
      <PasswordInput label="Password" value={password} onChangeText={setPassword} placeholder="Your password" />
      <Button label="Sign in" onPress={submit} disabled={!canSubmit} loading={pending} />
      <Pressable
        onPress={() => navigation.navigate('ForgotPassword')}
        accessibilityRole="button"
        accessibilityLabel="Forgot password"
        style={styles.linkRow}>
        <Text variant="caption" style={{color: theme.palette.brand.primary}}>
          Forgot password?
        </Text>
      </Pressable>
      <View style={styles.signUpRow}>
        <Text variant="caption" color="secondary">
          Registering a print shop?{' '}
        </Text>
        <Pressable onPress={() => navigation.navigate('SignUp')} accessibilityRole="button" accessibilityLabel="Register your print shop">
          <Text variant="caption" weight="600" style={{color: theme.palette.brand.primary}}>
            Register your shop
          </Text>
        </Pressable>
      </View>
      <Pressable
        onPress={() => setServerDialogVisible(true)}
        accessibilityRole="button"
        accessibilityLabel="Server settings"
        style={styles.serverLink}>
        <Text variant="micro" color="muted">
          Server: {apiConfigured ? 'connected' : 'not configured'} — change
        </Text>
      </Pressable>
      <ServerSettingsDialog visible={serverDialogVisible} onClose={() => setServerDialogVisible(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: 48,
    marginBottom: 24,
  },
  subtitle: {
    marginTop: 8,
  },
  banner: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  linkRow: {
    alignSelf: 'flex-end',
    marginTop: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  signUpRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    marginTop: 32,
  },
  serverLink: {
    alignSelf: 'center',
    marginTop: 24,
    minHeight: 44,
    justifyContent: 'center',
  },
});
