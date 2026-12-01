/**
 * Consumer profile (B13): identity, session status, links to orders,
 * notification settings, server settings and sign-out. Account deletion
 * is shown only when the backend supports it (contract pending, TD-001).
 */
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {
  Avatar,
  Card,
  Divider,
  ListRow,
  Screen,
  StatusBadge,
  Text,
  TopAppBar,
} from '../../design-system';
import {useTheme} from '../../design-system';
import {useSessionStore} from '../../stores/session';
import {useAppStore} from '../../stores/app';
import {getEnv} from '../../config/env';
import {ServerSettingsDialog} from '../auth/ServerSettingsDialog';
import {useState} from 'react';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerTabParamList, ConsumerStackParamList, RootStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<ConsumerTabParamList, 'Profile'>,
  NativeStackScreenProps<ConsumerStackParamList> & NativeStackScreenProps<RootStackParamList>
>;

const ROLE_LABELS = {owner: 'Shop owner', operator: 'Operator', staff: 'Shop staff', admin: 'Platform admin', customer: 'Customer'} as const;

export function ProfileScreen({navigation}: Props) {
  const theme = useTheme();
  const user = useSessionStore(s => s.user ?? null);
  const verified = useSessionStore(s => s.verified);
  const apiConfigured = useAppStore(s => s.apiConfigured);
  const [serverDialogVisible, setServerDialogVisible] = useState(false);

  return (
    <Screen>
      <TopAppBar title="Profile" />
      <Card style={styles.identityCard}>
        <View style={styles.identityRow}>
          <Avatar name={user ? user.email.split('@')[0] ?? 'User' : 'Guest'} size={56} />
          <View style={styles.identityText}>
            <Text variant="heading" numberOfLines={1}>
              {user ? user.email.split('@')[0] ?? user.email : 'Guest'}
            </Text>
            <Text variant="caption" color="muted" numberOfLines={1}>
              {user?.email ?? 'Profile unavailable offline'}
            </Text>
          </View>
          {user ? <StatusBadge label={ROLE_LABELS[user.role]} tone="brand" /> : null}
        </View>
        {!verified ? (
          <Card elevation="none" style={[styles.verifyBanner, {backgroundColor: 'transparent', borderWidth: 0}]}>
            <Text variant="caption" color="secondary">
              Your session could not be verified with the server right now; some information may be out of date.
            </Text>
          </Card>
        ) : null}
      </Card>
      {!user ? (
        <Card elevation="none" style={[styles.guestCard, {backgroundColor: theme.palette.brandFaint}]}>
          <Text variant="body" color="secondary">
            You are browsing as a guest — orders placed on this device are tracked from Your orders below. Shop owners
            and staff can sign in to manage their shop.
          </Text>
        </Card>
      ) : null}
      <Card style={styles.rowsCard}>
        <ListRow icon="receipt-long" label="Your orders" onPress={() => navigation.navigate('ConsumerTabs', {screen: 'Orders'})} />
        <Divider />
        <ListRow icon="notifications" label="Notification settings" onPress={() => navigation.navigate('NotificationSettings')} />
        <Divider />
        <ListRow icon="help-outline" label="Help & support" onPress={() => navigation.navigate('Support')} />
        <Divider />
        <ListRow
          icon="dns"
          label="Printelyx server"
          value={apiConfigured ? 'Connected' : 'Not configured'}
          onPress={() => setServerDialogVisible(true)}
        />
        <Divider />
        <ListRow icon="info" label="API endpoint" value={getEnv().apiBaseUrl || '—'} />
        <Divider />
        {user ? (
          <ListRow
            icon="logout"
            label="Sign out & account actions"
            danger
            onPress={() => navigation.navigate('AccountOverview')}
            accessibilityHint="Opens account actions including sign out"
          />
        ) : (
          <ListRow
            icon="storefront"
            label="Shopkeeper sign in / register your shop"
            onPress={() => navigation.navigate('SignIn')}
            accessibilityHint="Opens the shopkeeper sign-in screen"
          />
        )}
      </Card>
      <Text variant="micro" color="muted" align="center" style={styles.version}>
        Printelyx 0.1.0 · Android
      </Text>
      <ServerSettingsDialog visible={serverDialogVisible} onClose={() => setServerDialogVisible(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  identityCard: {
    marginTop: 8,
  },
  guestCard: {
    marginTop: 12,
    padding: 12,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  identityText: {
    flex: 1,
  },
  verifyBanner: {
    marginTop: 8,
    padding: 0,
  },
  rowsCard: {
    marginTop: 16,
    paddingVertical: 4,
  },
  version: {
    marginTop: 16,
  },
});
