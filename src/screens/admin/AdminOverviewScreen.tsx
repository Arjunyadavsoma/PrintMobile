/**
 * Admin overview (D1): platform statistics and health indicators from the
 * admin overview endpoint, with links to each admin section.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Card, Divider, ErrorState, ListRow, PageLoading, Screen, StatusBadge, Text} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {adminApi, AdminOverview} from '../../services/api/admin';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AdminStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminOverview'>;

export function AdminOverviewScreen({navigation}: Props) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await adminApi.getOverview(services.api);
      setOverview(result);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats: {label: string; value: number | null}[] = overview
    ? [
        {label: 'Customers', value: overview.totalCustomers},
        {label: 'Merchants', value: overview.totalMerchants},
        {label: 'Orders', value: overview.totalOrders},
        {label: 'Verified payments', value: overview.verifiedPayments},
        {label: 'Pending disputes', value: overview.pendingDisputes},
      ]
    : [];

  return (
    <Screen>
      <Text variant="title" style={styles.title}>
        Platform overview
      </Text>
      {phase === 'loading' ? <PageLoading /> : null}
      {phase === 'error' ? (
        <ErrorState message={error ?? 'Could not load the overview.'} retryable onRetry={load} />
      ) : null}
      {phase === 'ready' && overview ? (
        <>
          <Card style={styles.healthCard}>
            <View style={styles.healthRow}>
              <Text variant="subheading">System health</Text>
              <StatusBadge
                label={overview.systemHealth}
                tone={overview.systemHealth === 'healthy' ? 'success' : overview.systemHealth === 'degraded' ? 'warning' : 'neutral'}
              />
            </View>
            {overview.notes ? (
              <Text variant="caption" color="secondary">
                {overview.notes}
              </Text>
            ) : null}
          </Card>
          <Card style={styles.statsCard}>
            {stats.map((stat, index) => (
              <View key={stat.label}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.statRow}>
                  <Text variant="body">{stat.label}</Text>
                  <Text variant="subheading">{stat.value ?? '—'}</Text>
                </View>
              </View>
            ))}
          </Card>
          <Card style={styles.linksCard}>
            <ListRow icon="storefront" label="Shops" onPress={() => navigation.navigate('AdminShops')} />
            <ListRow icon="people" label="Users" onPress={() => navigation.navigate('AdminUsers')} />
            <ListRow icon="receipt-long" label="Orders" onPress={() => navigation.navigate('AdminOrders')} />
            <ListRow icon="payments" label="Payments & disputes" onPress={() => navigation.navigate('AdminPayments')} />
            <ListRow icon="settings" label="System configuration" onPress={() => navigation.navigate('AdminConfig')} />
            <ListRow
              icon="logout"
              label="Sign out"
              danger
              onPress={() => navigation.navigate('AccountOverview')}
            />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 8,
    marginBottom: 16,
  },
  healthCard: {
    marginBottom: 12,
  },
  healthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statsCard: {
    paddingVertical: 4,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  linksCard: {
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
});
