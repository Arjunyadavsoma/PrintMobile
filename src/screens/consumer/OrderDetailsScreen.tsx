/**
 * Order details (B10): server-recorded order state, timeline, documents
 * and payment. Statuses come only from the backend; live polling arrives
 * with Phase 7 (this screen refreshes manually and on focus).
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
import {orderStatusTone, paymentStatusTone} from '../../design-system';
import {ORDER_STATUS_LABELS} from '../../design-system';
import {getServices} from '../../services/registry';
import {ordersApi, Order} from '../../services/api/orders';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'OrderDetails'>;

/** Statuses that can still change — auto-refreshed while active. */
const ACTIVE_STATUSES = ['pending', 'accepted', 'processing', 'ready'];

const ORDER_TIMELINE_LABELS: Record<string, string> = {
  pending: 'Order placed',
  accepted: 'Accepted by the shop',
  processing: 'Printing',
  ready: 'Ready for pickup',
  completed: 'Picked up',
  rejected: 'Rejected by the shop',
  cancelled: 'Cancelled',
  unknown: 'Status update',
};

function toTimeline(order: Order): TimelineEvent[] {
  if (order.timeline.length === 0) {
    return [
      {
        title: ORDER_TIMELINE_LABELS[order.status] ?? 'Status update',
        time: order.updatedAt,
        state: 'current',
      },
    ];
  }
  return order.timeline.map((event, index, all) => ({
    title: ORDER_TIMELINE_LABELS[event.status] ?? 'Status update',
    time: event.at,
    caption: event.note ?? undefined,
    state: index === all.length - 1 ? 'current' : 'done',
  }));
}

export function OrderDetailsScreen({navigation, route}: Props) {
  const orderId = route.params?.orderId ?? '';
  const [order, setOrder] = useState<Order | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await ordersApi.getOrder(services.api, orderId);
      setOrder(result);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  // Live tracking (B10): poll while the order can still change, and
  // refresh whenever the app returns to the foreground.
  const isActive = order !== null && ACTIVE_STATUSES.includes(order.status);
  useEffect(() => {
    if (!isActive) {
      return;
    }
    const interval = setInterval(() => {
      load();
    }, 10000);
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
      const updated = await ordersApi.cancelOrder(services.api, orderId);
      setOrder(updated);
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

  const cancellable = order.status === 'pending' || order.status === 'accepted';

  return (
    <Screen refresh refreshing={false} onRefresh={load} padded={false}>
      <View style={styles.topBar}>
        <IconButton icon="arrow-back" label="Go back" onPress={() => navigation.goBack()} />
        <IconButton icon="refresh" label="Refresh order" onPress={load} />
      </View>
      <View style={styles.inner}>
        <Text variant="title">{order.shopName}</Text>
        <View style={styles.referenceRow}>
          <Text variant="caption" color="muted">
            {order.reference}
          </Text>
          <StatusBadge
            label={order.status === 'unknown' ? 'Status unavailable' : ORDER_STATUS_LABELS[order.status]}
            tone={orderStatusTone(order.status)}
          />
          <StatusBadge
            label={order.paymentStatus === 'unknown' ? 'Payment unknown' : `Payment ${order.paymentStatus}`}
            tone={paymentStatusTone(order.paymentStatus)}
          />
        </View>
        <Text variant="caption" color="muted" style={styles.updated}>
          Updated {order.updatedAt || '—'}
          {order.estimatedReadyAt ? ` · estimated ready ${order.estimatedReadyAt}` : ''}
        </Text>

        <Card style={styles.card}>
          <Text variant="subheading">Order timeline</Text>
          <View style={styles.timelineWrap}>
            <Timeline events={toTimeline(order)} />
          </View>
        </Card>

        <Card style={styles.card}>
          <Text variant="subheading">Documents</Text>
          {order.items.map(item => (
            <View key={item.documentId} style={styles.itemRow}>
              <Text variant="body" style={styles.itemName} numberOfLines={1}>
                {item.fileName}
              </Text>
              <Text variant="caption" color="muted">
                {item.pageCount ?? '…'} pages · {item.copies}× {item.paperSize.toUpperCase()} ·{' '}
                {item.colorMode === 'bw' ? 'B&W' : item.colorMode === 'color' ? 'color' : 'mixed'}
              </Text>
            </View>
          ))}
          <Divider />
          <View style={styles.totalRow}>
            <Text variant="subheading">Total</Text>
            <Text variant="subheading">
              {order.totalAmount ?? '—'} {order.currency ?? ''}
            </Text>
          </View>
        </Card>

        {cancellable ? (
          <Button
            label="Cancel order"
            variant="destructive"
            loading={cancelling}
            onPress={() => setConfirmCancel(true)}
          />
        ) : null}
        <Text variant="caption" color="muted" style={styles.note}>
          {isActive
            ? 'This order updates automatically every few seconds while it is active.'
            : 'Status updates come from the shop\'s server. Pull down to refresh.'}
        </Text>
        <Button
          label="Report a problem with this order"
          variant="ghost"
          onPress={() => navigation.navigate('Support')}
        />
      </View>
      <ConfirmationDialog
        visible={confirmCancel}
        title="Cancel this order?"
        message="The shop will be notified. Refunds (if any) follow the shop's policy."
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
  },
  referenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    marginTop: 8,
  },
  updated: {
    marginTop: 8,
  },
  card: {
    marginTop: 16,
  },
  timelineWrap: {
    marginTop: 12,
  },
  itemRow: {
    paddingVertical: 8,
  },
  itemName: {
    marginBottom: 2,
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
