/**
 * Order history — the REAL guest model (Phase 14.5/14.8): the SaaS keeps
 * server-side history only for signed-in customers (Clerk, web-only), so
 * Android tracks the orders placed on this device by their per-order
 * tokens (AsyncStorage) and refreshes live status from
 * `GET /api/v1/o/[token]` per order. No history is ever fabricated.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {
  Card,
  EmptyState,
  ErrorState,
  ListSkeleton,
  Screen,
  SearchField,
  StatusBadge,
  Text,
} from '../../design-system';
import {getServices} from '../../services/registry';
import {ordersApi, TrackedOrder} from '../../services/api/saas/ordersApi';
import {formatPaiseAsINR, normalizeOrderStatus} from '../../services/api/saas/types';
import {GuestOrder, loadGuestOrders} from '../../services/storage/guestOrders';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerTabParamList, ConsumerStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<ConsumerTabParamList, 'Orders'>,
  NativeStackScreenProps<ConsumerStackParamList>
>;

const STATUS_LABELS: Record<string, string> = {
  awaiting_payment: 'Awaiting payment',
  payment_submitted: 'Payment under review',
  paid: 'Paid',
  queued: 'Queued',
  printing: 'Printing',
  partially_printed: 'Partially printed',
  ready: 'Ready for pickup',
  collected: 'Picked up',
  cancelled: 'Cancelled',
  failed: 'Failed',
  expired: 'Expired',
  unknown: 'Status unavailable',
};

export function OrdersScreen({navigation}: Props) {
  const [search, setSearch] = useState('');
  const [, setTokens] = useState<GuestOrder[]>([]);
  const [tracked, setTracked] = useState<Array<TrackedOrder & {_token: string}>>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const stored: GuestOrder[] = await loadGuestOrders();
    setTokens(stored);
    if (stored.length === 0) {
      setTracked([]);
      setPhase('ready');
      setError(null);
      return;
    }
    try {
      const services = getServices();
      const results = await Promise.all(
        stored.map(guest =>
          ordersApi.trackOrder(services.api, guest.token).then(order => ({...order, _token: guest.token})).catch(() => null),
        ),
      );
      setTracked(results.filter((order): order is TrackedOrder & {_token: string} => order !== null));
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(String(e));
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible =
    search.trim() === ''
      ? tracked
      : tracked.filter(order =>
          `${order.orderNumber ?? ''} ${order.shop?.name ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()),
        );

  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <Text variant="heading">Your orders</Text>
        <Text variant="caption" color="muted">
          Orders placed on this device, tracked live from the shop's server.
        </Text>
      </View>
      <SearchField value={search} onChangeText={setSearch} placeholder="Search order number or shop" accessibilityLabel="Search your orders" />
      <FlatList
        data={visible}
        keyExtractor={order => order._token}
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
              <ListSkeleton rows={3} />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load your orders.'} retryable onRetry={load} />
          ) : (
            <EmptyState
              icon="receipt-long"
              title="No orders yet"
              message="When you place an order, it is tracked here by its secure order link."
            />
          )
        }
        renderItem={({item}) => {
          const status = normalizeOrderStatus(item.status);
          return (
            <Card
              style={styles.orderCard}
              onPress={() => navigation.navigate('OrderDetails', {orderToken: item._token})}
              accessibilityLabel={`Order ${item.orderNumber ?? ''} at ${item.shop?.name ?? 'shop'}`}>
              <View style={styles.cardRow}>
                <View style={styles.cardText}>
                  <Text variant="subheading" numberOfLines={1}>
                    {item.shop?.name ?? 'Your order'}
                  </Text>
                  <Text variant="caption" color="muted" numberOfLines={1}>
                    {item.orderNumber ? `#${item.orderNumber}` : 'Order'} · {formatPaiseAsINR(item.totalPaise)}
                    {item.pickupCode ? ` · pickup ${item.pickupCode}` : ''}
                  </Text>
                </View>
                <StatusBadge
                  label={STATUS_LABELS[item.status] ?? item.status}
                  tone={status === 'ready' || status === 'collected' ? 'success' : status === 'cancelled' || status === 'failed' || status === 'expired' ? 'danger' : status === 'awaiting_payment' ? 'warning' : 'info'}
                />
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
    marginBottom: 12,
    gap: 4,
  },
  listContent: {
    paddingBottom: 32,
    paddingTop: 12,
  },
  skeletonWrap: {
    marginTop: 8,
  },
  orderCard: {
    marginBottom: 8,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardText: {
    flex: 1,
  },
});
