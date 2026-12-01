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

const ROLE_LABELS = {owner: 'Shop owner', operator: 'Operator', staff: 'Shop staff', admin: 'Platform admin', customer: 'Customer'} as const;

export function AccountOverviewScreen() {
  const theme = useTheme();
  const user = useSessionStore(s => s.user);
  const verified = useSessionStore(s => s.verified);
  const signOut = useSessionStore(s => s.signOut);
  // NOTE: the SaaS has no email-verification endpoint — nothing is faked.
  const apiConfigured = useAppStore(s => s.apiConfigured);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [serverDialogVisible, setServerDialogVisible] = useState(false);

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
          <Avatar name={user ? user.email.split('@')[0] ?? 'User' : 'Guest'} size={56} />
          <View style={styles.profileText}>
            <Text variant="heading" numberOfLines={1}>
              {user ? user.email.split('@')[0] ?? user.email : 'Not signed in'}
            </Text>
            <Text variant="caption" color="muted" numberOfLines={1}>
              {user?.email ?? 'Not signed in'}
            </Text>
          </View>
          {user ? <StatusBadge label={ROLE_LABELS[user.role]} tone="brand" /> : null}
        </View>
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
