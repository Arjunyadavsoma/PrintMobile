/**
 * Order tracking — the REAL guest contract (Phase 14.5/14.8):
 * `GET /api/v1/o/[token]` (the token IS the credential) with pull-to-refresh
 * and auto-polling while the order is active. Statuses are the SaaS's
 * 13-state machine — nothing is invented client-side.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {AppState, StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
  ConfirmationDialog,
  Divider,
  ErrorState,
  IconButton,
  PageLoading,
  Screen,
  StatusBadge,
  Text,
  Timeline,
  TimelineEvent,
  TopAppBar,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {ordersApi, TrackedOrder} from '../../services/api/saas/ordersApi';
import {formatPaiseAsINR, OrderStatus, normalizeOrderStatus} from '../../services/api/saas/types';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'OrderDetails'>;

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  awaiting_payment: 'Awaiting payment',
  payment_submitted: 'Payment under review',
  paid: 'Paid',
  queued: 'Queued for printing',
  printing: 'Printing',
  partially_printed: 'Partially printed',
  ready: 'Ready for pickup',
  collected: 'Picked up',
  paid_on_pickup: 'Paid on pickup',
  cancelled: 'Cancelled',
  failed: 'Failed',
  expired: 'Expired',
  unknown: 'Status unavailable',
};

const ACTIVE_STATUSES: OrderStatus[] = ['awaiting_payment', 'payment_submitted', 'queued', 'printing', 'partially_printed'];

const EVENT_LABELS: Record<string, string> = {
  order_placed: 'Order placed',
  order_placed_counter: 'Order placed at the counter',
  payment_submitted: 'Payment submitted',
  payment_confirmed: 'Payment confirmed by the shop',
  order_cancelled: 'Order cancelled',
  order_ready: 'Ready for pickup',
};

function toTimeline(order: TrackedOrder): TimelineEvent[] {
  if (order.events.length === 0) {
    return [{title: STATUS_LABELS[order.status] ?? 'Status update', time: order.placedAt ?? undefined, state: 'current'}];
  }
  return order.events.map((event, index, all) => ({
    title: EVENT_LABELS[event.type] ?? event.type.replace(/_/g, ' '),
    time: event.at,
    state: index === all.length - 1 ? 'current' : 'done',
  }));
}

export function OrderDetailsScreen({navigation, route}: Props) {
  const orderToken = route.params?.orderToken ?? '';
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await ordersApi.trackOrder(services.api, orderToken);
      setOrder(result);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, [orderToken]);

  useEffect(() => {
    load();
  }, [load]);

  // Poll while the order can still change; refresh when the app foregrounds.
  const isActive = order !== null && ACTIVE_STATUSES.includes(normalizeOrderStatus(order.status) as OrderStatus);
  useEffect(() => {
    if (!isActive) {
      return;
    }
    const interval = setInterval(() => {
      load();
    }, 15000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        load();
      }
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [isActive, load]);

  const doCancel = async () => {
    setConfirmCancel(false);
    setCancelling(true);
    try {
      const services = getServices();
      await ordersApi.cancelOrder(services.api, orderToken);
      await load();
    } catch (e) {
      setError(toAppError(e).message);
    } finally {
      setCancelling(false);
    }
  };

  if (phase === 'loading') {
    return (
      <Screen scroll={false}>
        <TopAppBar title="Order" onBack={() => navigation.goBack()} />
        <PageLoading />
      </Screen>
    );
  }

  if (phase === 'error' || !order) {
    return (
      <Screen scroll={false}>
        <TopAppBar title="Order" onBack={() => navigation.goBack()} />
        <ErrorState message={error ?? 'This order could not be loaded.'} retryable onRetry={load} />
      </Screen>
    );
  }

  const status = normalizeOrderStatus(order.status);
  const cancellable = order.status === 'awaiting_payment' || order.status === 'payment_submitted';

  return (
    <Screen refresh refreshing={refreshing} onRefresh={async () => {setRefreshing(true); await load(); setRefreshing(false);}} padded={false}>
      <View style={styles.topBar}>
        <IconButton icon="arrow-back" label="Go back" onPress={() => navigation.goBack()} />
        <IconButton icon="refresh" label="Refresh order" onPress={load} />
      </View>
      <View style={styles.inner}>
        <Text variant="title">{order.shop?.name ?? 'Your order'}</Text>
        <View style={styles.metaRow}>
          <StatusBadge label={STATUS_LABELS[order.status] ?? order.status} tone={status === 'ready' || status === 'collected' ? 'success' : status === 'cancelled' || status === 'failed' || status === 'expired' ? 'danger' : status === 'awaiting_payment' ? 'warning' : 'info'} />
          {order.payment ? (
            <StatusBadge
              label={`Payment ${order.payment.status.toLowerCase()}`}
              tone={order.payment.status === 'CONFIRMED' ? 'success' : order.payment.status === 'REJECTED' ? 'danger' : 'warning'}
            />
          ) : null}
        </View>
        <Text variant="caption" color="muted" style={styles.meta}>
          {order.orderNumber ? `Order #${order.orderNumber}` : 'Order'}
          {order.pickupCode ? ` · pickup code ${order.pickupCode}` : ''}
          {` · ${formatPaiseAsINR(order.totalPaise)}`}
        </Text>

        <Card style={styles.card}>
          <Text variant="subheading">Timeline</Text>
          <View style={styles.timelineWrap}>
            <Timeline events={toTimeline(order)} />
          </View>
        </Card>

        {order.files.length > 0 ? (
          <Card style={styles.card}>
            <Text variant="subheading">Documents</Text>
            {order.files.map(file => (
              <View key={file.id} style={styles.fileRow}>
                <View style={styles.fileText}>
                  <Text variant="body" numberOfLines={1}>
                    {file.name}
                  </Text>
                  <Text variant="caption" color="muted">
                    {file.pageCount ?? '…'} pages · {file.copies}× {file.paperSize.toUpperCase()} ·{' '}
                    {file.colorMode === 'color' ? 'color' : file.colorMode === 'mixed' ? 'mixed' : 'B&W'}
                  </Text>
                </View>
                <Text variant="caption" color="secondary">
                  {formatPaiseAsINR(file.pricePaise)}
                </Text>
              </View>
            ))}
            <Divider />
            <View style={styles.totalRow}>
              <Text variant="subheading">Total</Text>
              <Text variant="subheading">{formatPaiseAsINR(order.totalPaise)}</Text>
            </View>
          </Card>
        ) : null}

        {order.shop ? (
          <Card elevation="none" style={styles.card}>
            <Text variant="caption" color="secondary">
              {order.shop.address}
              {order.shop.phone ? ` · ${order.shop.phone}` : ''}
            </Text>
          </Card>
        ) : null}

        {cancellable ? (
          <Button label="Cancel order" variant="destructive" loading={cancelling} onPress={() => setConfirmCancel(true)} />
        ) : null}
        <Text variant="caption" color="muted" style={styles.note}>
          {isActive ? 'This order updates automatically while it is active.' : 'Pull down to refresh.'}
        </Text>
      </View>
      <ConfirmationDialog
        visible={confirmCancel}
        title="Cancel this order?"
        message="The shop will be notified. Paid amounts follow the shop's refund policy."
        confirmLabel="Cancel order"
        destructive
        loading={cancelling}
        onConfirm={doCancel}
        onDismiss={() => setConfirmCancel(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  inner: {
    padding: 16,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 32,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    marginTop: 8,
  },
  meta: {
    marginTop: 8,
  },
  card: {
    marginTop: 16,
  },
  timelineWrap: {
    marginTop: 12,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  fileText: {
    flex: 1,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  note: {
    marginTop: 12,
    marginBottom: 16,
  },
});
