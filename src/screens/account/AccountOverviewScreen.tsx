/**
 * Account overview (Phase 3 post-auth landing): session identity, email
 * verification, server endpoint and sign-out. Phase 4+ replaces this as
 * the consumer landing (tabs) but keeps it reachable from profiles.
 */
import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {
  Avatar,
  Button,
  Card,
  ConfirmationDialog,
  Divider,
  ListRow,
  Screen,
  StatusBadge,
  Text,
  useTheme,
} from '../../design-system';
import {useSessionStore} from '../../stores/session';
import {useAppStore} from '../../stores/app';
import {getEnv} from '../../config/env';
import {ServerSettingsDialog} from '../auth/ServerSettingsDialog';
import {useSnackbar} from '../../design-system';

const ROLE_LABELS = {consumer: 'Customer', merchant: 'Merchant', admin: 'Admin'} as const;

export function AccountOverviewScreen() {
  const theme = useTheme();
  const {show: showSnackbar} = useSnackbar();
  const session = useSessionStore(s => s.session);
  const verified = useSessionStore(s => s.verified);
  const signOut = useSessionStore(s => s.signOut);
  const resendEmailVerification = useSessionStore(s => s.resendEmailVerification);
  const apiConfigured = useAppStore(s => s.apiConfigured);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [serverDialogVisible, setServerDialogVisible] = useState(false);
  const [resending, setResending] = useState(false);

  const user = session?.user ?? null;

  const resend = async () => {
    setResending(true);
    try {
      await resendEmailVerification();
      showSnackbar('Verification email sent. Check your inbox.', 'success');
    } catch {
      // Errors surface through the session store banner on other screens;
      // here the snackbar is the feedback channel.
      showSnackbar('Could not send the verification email. Try again.', 'error');
    } finally {
      setResending(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="display">Your account</Text>
      </View>
      {!verified ? (
        <Card elevation="none" style={{backgroundColor: theme.palette.brandFaint, borderWidth: 0, marginBottom: 16}}>
          <Text variant="caption" color="secondary">
            Your session could not be verified with the server right now. Some information may be unavailable or out of
            date.
          </Text>
        </Card>
      ) : null}
      <Card style={styles.profileCard}>
        <View style={styles.profileRow}>
          <Avatar name={user?.name ?? 'Printelyx User'} size={56} />
          <View style={styles.profileText}>
            <Text variant="heading" numberOfLines={1}>
              {user?.name ?? 'Signed-in user'}
            </Text>
            <Text variant="caption" color="muted" numberOfLines={1}>
              {user?.email ?? 'Profile unavailable offline'}
            </Text>
          </View>
          {user ? <StatusBadge label={ROLE_LABELS[user.role]} tone="brand" /> : null}
        </View>
        {user && !user.emailVerified ? (
          <>
            <Divider />
            <View style={styles.verifyRow}>
              <View style={styles.verifyText}>
                <Text variant="subheading">Email not verified</Text>
                <Text variant="caption" color="secondary">
                  Verify your email to secure account recovery.
                </Text>
              </View>
              <Button label="Resend" variant="secondary" onPress={resend} loading={resending} block={false} />
            </View>
          </>
        ) : null}
      </Card>
      <Card style={styles.rowsCard}>
        <ListRow
          icon="dns"
          label="Printelyx server"
          value={apiConfigured ? 'Connected' : 'Not configured'}
          onPress={() => setServerDialogVisible(true)}
          accessibilityHint="Opens the server address settings"
        />
        <Divider />
        <ListRow icon="info" label="API endpoint" value={getEnv().apiBaseUrl || '—'} />
      </Card>
      <Button
        label="Sign out"
        variant="destructive"
        onPress={() => setConfirmSignOut(true)}
        style={styles.signOut}
      />
      <Text variant="micro" color="muted" align="center" style={styles.version}>
        Printelyx 0.1.0 · Android
      </Text>
      <ConfirmationDialog
        visible={confirmSignOut}
        title="Sign out?"
        message="You will need to sign in again to place orders."
        confirmLabel="Sign out"
        destructive
        onConfirm={() => {
          setConfirmSignOut(false);
          signOut().catch(() => undefined);
        }}
        onDismiss={() => setConfirmSignOut(false)}
      />
      <ServerSettingsDialog visible={serverDialogVisible} onClose={() => setServerDialogVisible(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginVertical: 24,
  },
  profileCard: {
    marginBottom: 16,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileText: {
    flex: 1,
  },
  verifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 16,
  },
  verifyText: {
    flex: 1,
  },
  rowsCard: {
    marginBottom: 24,
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  signOut: {
    marginBottom: 16,
  },
  version: {
    marginTop: 8,
  },
});
