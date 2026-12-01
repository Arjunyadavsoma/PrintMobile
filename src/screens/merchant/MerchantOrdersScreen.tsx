/**
 * Merchant order queue (real contract, Phase 14.9):
 * `GET /api/v1/shops/me/orders?status=&limit=&offset=` — statuses are the
 * real 13-value machine; every action opens the order details screen.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  ListSkeleton,
  Screen,
  StatusBadge,
  Tabs,
  TabItem,
  Text,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {formatPaiseAsINR, OrderStatus, normalizeOrderStatus} from '../../services/api/saas/types';
import {merchantApi, MerchantOrder} from '../../services/api/saas/merchantApi';
import {getServices} from '../../services/registry';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantTabParamList, MerchantStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MerchantTabParamList, 'MerchantOrders'>,
  NativeStackScreenProps<MerchantStackParamList>
>;

type QueueTab = OrderStatus | 'all';

const TABS: TabItem<QueueTab>[] = [
  {value: 'awaiting_payment', label: 'Unpaid'},
  {value: 'payment_submitted', label: 'Under review'},
  {value: 'paid', label: 'Paid'},
  {value: 'printing', label: 'Printing'},
  {value: 'ready', label: 'Ready'},
  {value: 'all', label: 'All'},
];

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  awaiting_payment: 'Awaiting payment',
  payment_submitted: 'Payment under review',
  paid: 'Paid',
  queued: 'Queued',
  printing: 'Printing',
  partially_printed: 'Partially printed',
  ready: 'Ready for pickup',
  collected: 'Collected',
  paid_on_pickup: 'Paid on pickup',
  cancelled: 'Cancelled',
  failed: 'Failed',
  expired: 'Expired',
  unknown: 'Status unavailable',
  all: 'All',
};

export function MerchantOrdersScreen({navigation}: Props) {
  const [tab, setTab] = useState<QueueTab>('awaiting_payment');
  const [orders, setOrders] = useState<MerchantOrder[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await merchantApi.listOrders(services.api, {
        status: tab === 'all' ? undefined : tab,
        limit: 50,
        offset: 0,
      });
      setOrders(result.orders);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <Text variant="title">Order queue</Text>
        <Button label="Refresh" variant="ghost" icon="refresh" onPress={load} block={false} />
      </View>
      <Tabs tabs={TABS} active={tab} onSelect={setTab} />
      <FlatList
        data={orders}
        keyExtractor={order => order.id}
        refreshing={refreshing}
        onRefresh={async () => {
          setRefreshing(true);
          await load();
          setRefreshing(false);
        }}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={4} />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load orders.'} retryable onRetry={load} />
          ) : (
            <EmptyState
              icon="inbox"
              title="No orders in this view"
              message="This status has nothing right now — pull to refresh."
            />
          )
        }
        renderItem={({item}) => {
          const status = normalizeOrderStatus(item.status);
          return (
            <Card style={styles.orderCard} onPress={() => navigation.navigate('MerchantOrderDetails', {orderId: item.id})}>
              <View style={styles.cardHeader}>
                <View style={styles.cardText}>
                  <Text variant="subheading" numberOfLines={1}>
                    {item.tokenNumber ? `${item.tokenNumber} · ` : ''}
                    {item.orderNumber ? `#${item.orderNumber}` : 'Order'}
                  </Text>
                  <Text variant="caption" color="muted" numberOfLines={1}>
                    {item.customerName ?? item.customerPhone ?? 'Guest customer'} ·{' '}
                    {item.urgent ? 'URGENT · ' : ''}
                    {item.placedAt ?? item.createdAt}
                  </Text>
                </View>
                <Text variant="subheading">{formatPaiseAsINR(item.totalAmountPaise)}</Text>
              </View>
              <Divider />
              <View style={styles.badgeRow}>
                <StatusBadge label={STATUS_LABELS[status] ?? status} tone={status === 'awaiting_payment' ? 'warning' : status === 'ready' || status === 'collected' ? 'success' : status === 'cancelled' || status === 'failed' ? 'danger' : 'info'} />
                {item.pickupCode ? <Text variant="caption" color="muted">pickup {item.pickupCode}</Text> : null}
              </View>
            </Card>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listContent: {
    paddingBottom: 32,
    paddingTop: 8,
  },
  skeletonWrap: {
    marginTop: 8,
  },
  orderCard: {
    padding: 12,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardText: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 12,
  },
});
