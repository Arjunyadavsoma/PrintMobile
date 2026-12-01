/**
 * System configuration (D6): read-only notice. No platform configuration
 * API exists in the repo (documented limitation); no secrets ever ship in
 * the app.
 */
import React from 'react';
import {Card, EmptyState, Screen, Text, TopAppBar} from '../../design-system';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AdminStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminConfig'>;

export function AdminConfigScreen({navigation}: Props) {
  return (
    <Screen>
      <TopAppBar title="System configuration" onBack={() => navigation.goBack()} />
      <EmptyState
        icon="settings"
        title="Configuration lives on the server"
        message="Platform configuration is managed by the Printelyx server console. No configuration API is exposed to mobile clients — and no secrets ship inside the app."
      />
      <Card elevation="none">
        <Text variant="caption" color="secondary">
          This is a deliberate boundary: the Android admin surface is monitoring-only. Configuration values
          (gateways, feature flags, retention) belong to the server, not to any app binary.
        </Text>
      </Card>
    </Screen>
  );
}
