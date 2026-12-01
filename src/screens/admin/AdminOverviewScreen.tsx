/**
 * Admin overview (real contract, Phase 14.11): `GET /api/v1/admin/analytics`
 * — platform stats, per-shop revenue, health (db/storage/cache/realtime/
 * agents), and operational queues (print queue, payment webhooks, devices).
 */
import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Card, Divider, ErrorState, ListRow, PageLoading, Screen, StatusBadge, Text} from '../../design-system';
import {toAppError} from '../../core/errors';
import {formatPaiseAsINR} from '../../services/api/saas/types';
import {adminApi, AdminOverview} from '../../services/api/saas/adminApi';
import {getServices} from '../../services/registry';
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
      setOverview(await adminApi.getAnalytics(services.api));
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

  const stats = overview
    ? [
        {label: 'Shops (active)', value: `${overview.platform.activeShops}/${overview.platform.totalShops}`},
        {label: 'Orders', value: String(overview.platform.totalOrders)},
        {label: 'Paid orders', value: String(overview.platform.paidOrders)},
        {label: 'Gross paid value', value: formatPaiseAsINR(overview.platform.grossPaidValuePaise)},
        {label: 'Pending verification', value: String(overview.platform.pendingPaymentVerification)},
        {label: 'Agents online/offline', value: `${overview.health.agentsOnline}/${overview.health.agentsOffline}`},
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
          <Card style={styles.card}>
            <View style={styles.healthRow}>
              <Text variant="subheading">System health</Text>
              <StatusBadge label={overview.health.database} tone={overview.health.database === 'healthy' ? 'success' : 'danger'} />
            </View>
            <Text variant="caption" color="muted">
              storage: {overview.health.storage} · cache: {overview.health.cache} · realtime: {overview.health.realtime}
            </Text>
          </Card>
          <Card style={styles.card}>
            {stats.map((stat, index) => (
              <View key={stat.label}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.statRow}>
                  <Text variant="body">{stat.label}</Text>
                  <Text variant="subheading">{stat.value}</Text>
                </View>
              </View>
            ))}
          </Card>
          <Card style={styles.card}>
            <Text variant="subheading">Top shops by verified revenue</Text>
            {overview.shops.slice(0, 5).map(shop => (
              <View key={shop.shopId} style={styles.statRow}>
                <Text variant="body" numberOfLines={1}>
                  {shop.shopName}
                </Text>
                <Text variant="caption" color="secondary">
                  {formatPaiseAsINR(shop.revenuePaise)} · {shop.paidOrders}
                </Text>
              </View>
            ))}
          </Card>
          <Card style={styles.card}>
            <ListRow icon="storefront" label="Shops" onPress={() => navigation.navigate('AdminShops')} />
            <ListRow icon="receipt-long" label="Orders" onPress={() => navigation.navigate('AdminOrders')} />
            <ListRow icon="payments" label="Payments" onPress={() => navigation.navigate('AdminPayments')} />
            <ListRow icon="settings" label="System configuration" onPress={() => navigation.navigate('AdminConfig')} />
            <ListRow icon="logout" label="Sign out" danger onPress={() => navigation.navigate('AccountOverview')} />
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
  card: {
    marginBottom: 12,
  },
  healthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
});
