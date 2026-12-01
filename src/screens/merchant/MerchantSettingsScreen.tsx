/**
 * Merchant settings (C10): shop preferences links, notification settings,
 * server settings, account actions and version. Account deletion is not
 * offered until the backend contract supports it (TD-001).
 */
import React, {useState} from 'react';
import {Card, Divider, ListRow, Screen, Text, TopAppBar} from '../../design-system';
import {getEnv} from '../../config/env';
import {useAppStore} from '../../stores/app';
import {ServerSettingsDialog} from '../auth/ServerSettingsDialog';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantTabParamList, MerchantStackParamList, RootStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MerchantTabParamList, 'MerchantSettings'>,
  NativeStackScreenProps<MerchantStackParamList> & NativeStackScreenProps<RootStackParamList>
>;

export function MerchantSettingsScreen({navigation}: Props) {
  const apiConfigured = useAppStore(s => s.apiConfigured);
  const [serverDialogVisible, setServerDialogVisible] = useState(false);

  return (
    <Screen>
      <TopAppBar title="Settings" />
      <Card style={styles.card}>
        <ListRow icon="notifications" label="Notification settings" onPress={() => navigation.navigate('MerchantNotificationSettings')} />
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
        <ListRow
          icon="logout"
          label="Sign out & account actions"
          danger
          onPress={() => navigation.navigate('AccountOverview')}
          accessibilityHint="Opens account actions including sign out"
        />
      </Card>
      <Text variant="micro" color="muted" align="center" style={styles.version}>
        Printelyx 0.1.0 · Android (merchant)
      </Text>
      <ServerSettingsDialog visible={serverDialogVisible} onClose={() => setServerDialogVisible(false)} />
    </Screen>
  );
}

const styles = {
  card: {marginTop: 8, paddingVertical: 4, paddingHorizontal: 16},
  version: {marginTop: 16},
} as const;
