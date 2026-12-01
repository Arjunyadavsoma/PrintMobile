/**
 * Merchant dashboard (real contract, Phase 14.9): counts and verified
 * revenue from `GET /api/v1/shops/me/analytics` (latest 200 orders —
 * the server computes everything; the app never derives metrics locally).
 */
import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {
  Card,
  ErrorState,
  ListRow,
  PageLoading,
  Screen,
  StatusBadge,
  Text,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {formatPaiseAsINR, OrderStatus} from '../../services/api/saas/types';
import {merchantApi, MerchantAnalytics} from '../../services/api/saas/merchantApi';
import {getServices} from '../../services/registry';
import {MerchantOrderStatusRow} from './MerchantOrderStatusRow';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantTabParamList, MerchantStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MerchantTabParamList, 'MerchantDashboard'>,
  NativeStackScreenProps<MerchantStackParamList>
>;

const STATUS_ORDER: OrderStatus[] = [
  'awaiting_payment',
  'payment_submitted',
  'paid',
  'queued',
  'printing',
  'partially_printed',
  'ready',
  'collected',
  'cancelled',
  'failed',
];

export function MerchantDashboardScreen({navigation}: Props) {
  const [analytics, setAnalytics] = useState<MerchantAnalytics | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await merchantApi.getAnalytics(services.api);
      setAnalytics(result);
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

  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <Text variant="title">Shop dashboard</Text>
        <StatusBadge label="Live from server" tone="info" />
      </View>
      {phase === 'loading' ? <PageLoading /> : null}
      {phase === 'error' ? (
        <ErrorState message={error ?? 'Could not load the dashboard.'} retryable onRetry={load} />
      ) : null}
      {phase === 'ready' && analytics ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Card style={styles.revenueCard}>
            <Text variant="caption" color="muted">
              Verified revenue (latest 200 orders)
            </Text>
            <Text variant="display">{formatPaiseAsINR(analytics.revenue.totalPaise)}</Text>
            <Text variant="micro" color="muted">
              Server-verified payments only — pending payments are excluded.
            </Text>
          </Card>
          <View style={styles.grid}>
            <Card elevation="none" style={styles.gridCell}>
              <Text variant="caption" color="muted">
                Orders
              </Text>
              <Text variant="title">{analytics.orderCount.total}</Text>
            </Card>
            <Card elevation="none" style={styles.gridCell}>
              <Text variant="caption" color="muted">
                Paid
              </Text>
              <Text variant="title">{analytics.orderCount.paid}</Text>
            </Card>
          </View>
          <Card style={styles.statusCard}>
            <Text variant="subheading">Orders by status</Text>
            {STATUS_ORDER.map(status => (
              <MerchantOrderStatusRow
                key={status}
                status={status}
                count={analytics.byStatus[status] ?? 0}
                onPress={() => navigation.navigate('MerchantTabs', {screen: 'MerchantOrders'})}
              />
            ))}
          </Card>
          <Card style={styles.linksCard}>
            <ListRow icon="receipt-long" label="Order queue" onPress={() => navigation.navigate('MerchantTabs', {screen: 'MerchantOrders'})} />
            <ListRow icon="storefront" label="Shop profile" onPress={() => navigation.navigate('MerchantShopProfile')} />
            <ListRow icon="insights" label="Analytics" onPress={() => navigation.navigate('MerchantAnalytics')} />
            <ListRow icon="print" label="Printers & devices" onPress={() => navigation.navigate('MerchantPrinters')} />
            <ListRow icon="payments" label="Payment events" onPress={() => navigation.navigate('MerchantPricing')} />
          </Card>
        </ScrollView>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  content: {
    paddingBottom: 32,
  },
  revenueCard: {
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  gridCell: {
    flex: 1,
    padding: 12,
  },
  statusCard: {
    padding: 16,
    marginBottom: 12,
  },
  linksCard: {
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
});
