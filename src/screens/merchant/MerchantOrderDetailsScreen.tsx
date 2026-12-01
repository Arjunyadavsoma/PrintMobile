/**
 * Merchant order details (C3 + C4): full order information, secure
 * presigned document downloads, configuration, payment verification,
 * timeline, and server-validated status transitions (accept / reject with
 * reason / start / ready / complete). Cross-shop orders fail with the
 * server's authorization error — never rendered as data.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {Linking, StyleSheet, View} from 'react-native';
import {
  BottomSheet,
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
  TextInput,
  Timeline,
  TimelineEvent,
  TopAppBar,
  useSnackbar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {ORDER_STATUS_LABELS, orderStatusTone, paymentStatusTone} from '../../design-system';
import {getServices} from '../../services/registry';
import {merchantApi, MerchantOrder} from '../../services/api/merchant';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantOrderDetails'>;

const TIMELINE_LABELS: Record<string, string> = {
  pending: 'Order placed',
  accepted: 'Accepted by the shop',
  processing: 'Printing',
  ready: 'Ready for pickup',
  completed: 'Picked up',
  rejected: 'Rejected by the shop',
  cancelled: 'Cancelled',
  unknown: 'Status update',
};

export function MerchantOrderDetailsScreen({navigation, route}: Props) {
  const theme = useTheme();
  const {show: showSnackbar} = useSnackbar();
  const orderId = route.params?.orderId ?? '';
  const [order, setOrder] = useState<MerchantOrder | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [rejectSheet, setRejectSheet] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [confirmAction, setConfirmAction] = useState<'processing' | 'ready' | 'completed' | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await merchantApi.getOrder(services.api, orderId);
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

  const runTransition = useCallback(
    async (action: () => Promise<MerchantOrder>, successMessage: string) => {
      setBusy(true);
      setTransitionError(null);
      try {
        const updated = await action();
        setOrder(updated);
        showSnackbar(successMessage, 'success');
      } catch (e) {
        setTransitionError(toAppError(e).message);
      } finally {
        setBusy(false);
      }
    },
    [showSnackbar],
  );

  const accept = () => runTransition(() => {
    const services = getServices();
    return merchantApi.acceptOrder(services.api, orderId);
  }, 'Order accepted');

  const reject = () => {
    if (rejectReason.trim() === '') {
      return;
    }
    setRejectSheet(false);
    runTransition(() => {
      const services = getServices();
      return merchantApi.rejectOrder(services.api, orderId, rejectReason.trim());
    }, 'Order rejected');
  };

  const advance = () => {
    if (!confirmAction || !order) {
      return;
    }
    const action = confirmAction;
    const message = action === 'processing' ? 'Printing started' : action === 'ready' ? 'Marked ready for pickup' : 'Order completed';
    setConfirmAction(null);
    runTransition(() => {
      const services = getServices();
      return merchantApi.updateOrderStatus(services.api, orderId, action);
    }, message);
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

  const timeline: TimelineEvent[] =
    order.timeline.length > 0
      ? order.timeline.map((event, index, all) => ({
          title: TIMELINE_LABELS[event.status] ?? 'Status update',
          time: event.at,
          caption: event.note ?? undefined,
          state: index === all.length - 1 ? 'current' : 'done',
        }))
      : [{title: TIMELINE_LABELS[order.status] ?? 'Status update', time: order.updatedAt, state: 'current'}];

  return (
    <Screen refresh refreshing={false} onRefresh={load} padded={false}>
      <View style={styles.topBar}>
        <IconButton icon="arrow-back" label="Go back" onPress={() => navigation.goBack()} />
        <IconButton icon="refresh" label="Refresh order" onPress={load} />
      </View>
      <View style={styles.inner}>
        <Text variant="title">{order.reference}</Text>
        <View style={styles.badgeRow}>
          <StatusBadge
            label={order.status === 'unknown' ? 'Status unavailable' : ORDER_STATUS_LABELS[order.status]}
            tone={orderStatusTone(order.status)}
          />
          <StatusBadge
            label={order.paymentStatus === 'unknown' ? 'Payment unknown' : `Payment ${order.paymentStatus}`}
            tone={paymentStatusTone(order.paymentStatus)}
          />
        </View>
        <Text variant="caption" color="muted" style={styles.meta}>
          {order.customerName ?? 'Customer'}
          {order.customerPhone ? ` · ${order.customerPhone}` : ''} · {order.updatedAt}
        </Text>

        <Card style={styles.card}>
          <Text variant="subheading">Documents</Text>
          {order.documents.map(doc => (
            <View key={doc.documentId} style={styles.docRow}>
              <View style={styles.docText}>
                <Text variant="body" numberOfLines={1}>
                  {doc.fileName}
                </Text>
                <Text variant="caption" color="muted">
                  {doc.pageCount ?? '…'} pages
                </Text>
              </View>
              {doc.downloadUrl ? (
                <Button
                  label="Open"
                  variant="secondary"
                  block={false}
                  onPress={() => Linking.openURL(doc.downloadUrl ?? '').catch(() => undefined)}
                />
              ) : (
                <Text variant="caption" color="muted">
                  No link
                </Text>
              )}
            </View>
          ))}
          {order.documents.length === 0 ? (
            <Text variant="caption" color="muted">
              No document records attached to this order.
            </Text>
          ) : null}
          <Text variant="micro" color="muted" style={styles.docNote}>
            Download links are issued by the server, are short-lived, and are not stored by the app.
          </Text>
        </Card>

        <Card style={styles.card}>
          <Text variant="subheading">Configuration & price</Text>
          {order.items.map(item => (
            <View key={item.documentId} style={styles.docRow}>
              <View style={styles.docText}>
                <Text variant="body" numberOfLines={1}>
                  {item.fileName}
                </Text>
                <Text variant="caption" color="muted">
                  {item.pageCount ?? '…'} pages · {item.copies}× {item.paperSize.toUpperCase()} ·{' '}
                  {item.colorMode === 'bw' ? 'B&W' : item.colorMode === 'color' ? 'color' : 'mixed'} ·{' '}
                  {item.sides === 'double' ? 'double-sided' : 'single-sided'}
                </Text>
              </View>
            </View>
          ))}
          {order.instructions ? (
            <>
              <Divider />
              <Text variant="caption" color="secondary" style={styles.instructions}>
                “{order.instructions}”
              </Text>
            </>
          ) : null}
          <Divider />
          <View style={styles.totalRow}>
            <Text variant="subheading">Total (server-verified)</Text>
            <Text variant="subheading">
              {order.totalAmount ?? '—'} {order.currency ?? ''}
            </Text>
          </View>
        </Card>

        <Card style={styles.card}>
          <Text variant="subheading">Timeline</Text>
          <View style={styles.timelineWrap}>
            <Timeline events={timeline} />
          </View>
        </Card>

        {transitionError ? (
          <Card elevation="none" style={[styles.errorCard, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
            <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
              {transitionError}
            </Text>
          </Card>
        ) : null}

        <View style={styles.actions}>
          {order.status === 'pending' ? (
            <>
              <Button label="Accept order" onPress={accept} loading={busy} style={styles.actionButton} />
              <Button
                label="Reject"
                variant="destructive"
                onPress={() => {
                  setRejectReason('');
                  setRejectSheet(true);
                }}
                disabled={busy}
                style={styles.actionButton}
              />
            </>
          ) : null}
          {order.status === 'accepted' ? (
            <Button label="Start printing" onPress={() => setConfirmAction('processing')} loading={busy} />
          ) : null}
          {order.status === 'processing' ? (
            <Button label="Mark ready for pickup" onPress={() => setConfirmAction('ready')} loading={busy} />
          ) : null}
          {order.status === 'ready' ? (
            <Button label="Mark picked up (completed)" onPress={() => setConfirmAction('completed')} loading={busy} />
          ) : null}
          {['completed', 'rejected', 'cancelled'].includes(order.status) ? (
            <Text variant="caption" color="muted" align="center">
              This order is closed. No further actions are available.
            </Text>
          ) : null}
        </View>
      </View>

      <BottomSheet visible={rejectSheet} title="Reject this order?" onClose={() => setRejectSheet(false)}>
        <Text variant="caption" color="secondary" style={styles.sheetIntro}>
          The customer will be notified with the reason. Refunds (if any) follow the shop's policy.
        </Text>
        <TextInput
          label="Reason"
          value={rejectReason}
          onChangeText={setRejectReason}
          placeholder="e.g. File is unreadable"
          multiline
        />
        <Button label="Reject order" variant="destructive" onPress={reject} disabled={rejectReason.trim() === ''} />
      </BottomSheet>

      <ConfirmationDialog
        visible={confirmAction !== null}
        title="Change order status?"
        message={
          confirmAction === 'processing'
            ? 'Confirm that printing has started for this order.'
            : confirmAction === 'ready'
              ? 'Confirm the printout is ready for pickup.'
              : 'Confirm the customer picked up this order.'
        }
        confirmLabel="Confirm"
        loading={busy}
        onConfirm={advance}
        onDismiss={() => setConfirmAction(null)}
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
  badgeRow: {
    flexDirection: 'row',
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
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  docText: {
    flex: 1,
  },
  docNote: {
    marginTop: 8,
  },
  instructions: {
    marginTop: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  timelineWrap: {
    marginTop: 12,
  },
  errorCard: {
    marginTop: 16,
  },
  actions: {
    marginTop: 24,
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  actionButton: {
    flex: 1,
    minWidth: 140,
  },
  sheetIntro: {
    marginBottom: 16,
  },
});
