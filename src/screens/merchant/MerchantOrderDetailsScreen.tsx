/**
 * Merchant order details (real contract, Phase 14.9): order + files from
 * `GET /api/v1/shops/me/orders/[id]`, server-validated transitions
 * (`/start`, `/print`, `/ready`, `/complete`, `/cancel` owner-only,
 * `/verify-payment` owner-only manual UPI verification). Every transition
 * is confirmed by the server; invalid ones surface the server's error.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {
  BottomSheet,
  Button,
  Card,
  Divider,
  ErrorState,
  IconButton,
  PageLoading,
  Screen,
  StatusBadge,
  Text,
  TextInput,
  TopAppBar,
  useSnackbar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {formatPaiseAsINR, OrderStatus, normalizeOrderStatus} from '../../services/api/saas/types';
import {merchantApi, MerchantOrder, MerchantOrderFile} from '../../services/api/saas/merchantApi';
import {getServices} from '../../services/registry';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantOrderDetails'>;

const STATUS_LABELS: Partial<Record<OrderStatus | 'unknown', string>> = {
  awaiting_payment: 'Awaiting payment',
  payment_submitted: 'Payment under review',
  paid: 'Paid',
  queued: 'Queued',
  printing: 'Printing',
  partially_printed: 'Partially printed',
  ready: 'Ready for pickup',
  collected: 'Collected',
  cancelled: 'Cancelled',
  failed: 'Failed',
  expired: 'Expired',
  unknown: 'Status unavailable',
};

function paymentLabel(order: MerchantOrder): string {
  if (order.paidAt) {
    return `Paid ${order.paidAt}${order.paymentUtr ? ` · UTR ${order.paymentUtr}` : ''}`;
  }
  if (order.status === 'payment_submitted') {
    return `Payment under review${order.paymentUtr ? ` · UTR ${order.paymentUtr}` : ''}`;
  }
  return 'Not paid yet';
}

export function MerchantOrderDetailsScreen({navigation, route}: Props) {
  const theme = useTheme();
  const {show: showSnackbar} = useSnackbar();
  const orderId = route.params?.orderId ?? '';
  const [order, setOrder] = useState<(MerchantOrder & {files?: MerchantOrderFile[]}) | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [verifySheet, setVerifySheet] = useState(false);
  const [txnReference, setTxnReference] = useState('');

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
    async (action: () => Promise<unknown>, message: string) => {
      setBusy(true);
      setTransitionError(null);
      try {
        await action();
        showSnackbar(message, 'success');
        await load();
      } catch (e) {
        setTransitionError(toAppError(e).message);
      } finally {
        setBusy(false);
      }
    },
    [load, showSnackbar],
  );

  const verifyPayment = (action: 'verify' | 'reject') => {
    const services = getServices();
    runTransition(
      () =>
        // Phase 15.6 live fix: for UTR-submitted UPI payments the order is in
        // `payment_submitted` and the SaaS UI-facing path is CONFIRM-payment
        // (verify-payment is the counter/off-platform path and 500s on
        // payment_submitted orders). Customer checkout is UPI-first in this
        // app, so confirm is the correct call; a supplied txnReference still
        // lands in the audit trail via the reference field.
        merchantApi.confirmPayment(services.api, orderId, {
          action: action === 'verify' ? 'confirm' : 'reject',
          method: 'upi',
          reason: txnReference.trim() === '' ? undefined : txnReference.trim(),
        }),
      action === 'verify' ? 'Payment confirmed' : 'Payment rejected',
    );
    setVerifySheet(false);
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

  const files = order.files ?? [];
  const status = normalizeOrderStatus(order.status);

  return (
    <Screen refresh refreshing={false} onRefresh={load} padded={false}>
      <View style={styles.topBar}>
        <IconButton icon="arrow-back" label="Go back" onPress={() => navigation.goBack()} />
        <IconButton icon="refresh" label="Refresh order" onPress={load} />
      </View>
      <View style={styles.inner}>
        <Text variant="title">
          {order.tokenNumber ? `${order.tokenNumber} · ` : ''}
          Order #{order.orderNumber ?? order.id.slice(0, 8)}
        </Text>
        <View style={styles.badgeRow}>
          <StatusBadge
            label={STATUS_LABELS[status] ?? order.status}
            tone={status === 'ready' || status === 'collected' || status === 'paid' ? 'success' : status === 'cancelled' || status === 'failed' || status === 'expired' ? 'danger' : status === 'awaiting_payment' ? 'warning' : 'info'}
          />
          {order.urgent ? <StatusBadge label="Urgent" tone="danger" /> : null}
        </View>
        <Text variant="caption" color="muted" style={styles.meta}>
          {order.customerName ?? order.customerPhone ?? 'Guest customer'}
          {` · ${order.placedAt ?? order.createdAt}`} · {paymentLabel(order)}
        </Text>
        {order.notes ? (
          <Card elevation="none" style={styles.card}>
            <Text variant="caption" color="secondary">
              Customer note: {order.notes}
            </Text>
          </Card>
        ) : null}

        <Card style={styles.card}>
          <Text variant="subheading">Files ({files.length})</Text>
          {files.map(file => (
            <View key={file.id} style={styles.fileRow}>
              <View style={styles.fileText}>
                <Text variant="body" numberOfLines={1}>
                  {file.filename}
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
            <Text variant="subheading">Total (server)</Text>
            <Text variant="subheading">{formatPaiseAsINR(order.totalAmountPaise)}</Text>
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
          {order.status === 'awaiting_payment' ? (
            <Button label="Verify payment" onPress={() => setVerifySheet(true)} loading={busy} style={styles.actionButton} />
          ) : null}
          {(order.status === 'paid' || order.status === 'queued') && files.length > 0 ? (
            <Button
              label="Start printing"
              loading={busy}
              style={styles.actionButton}
              onPress={() => runTransition(() => merchantApi.startOrder(getServices().api, orderId), 'Printing started')}
            />
          ) : null}
          {order.status === 'printing' || order.status === 'partially_printed' ? (
            <Button
              label="Mark ready for pickup"
              loading={busy}
              style={styles.actionButton}
              onPress={() => runTransition(() => merchantApi.markReady(getServices().api, orderId), 'Marked ready')}
            />
          ) : null}
          {order.status === 'ready' ? (
            <Button
              label="Mark picked up (complete)"
              loading={busy}
              style={styles.actionButton}
              onPress={() => runTransition(() => merchantApi.completeOrder(getServices().api, orderId), 'Order completed')}
            />
          ) : null}
          {['awaiting_payment', 'payment_submitted', 'paid', 'queued'].includes(order.status) ? (
            <Button
              label="Cancel order"
              variant="destructive"
              disabled={busy}
              style={styles.actionButton}
              onPress={() =>
                runTransition(
                  () => merchantApi.cancelOrder(getServices().api, orderId, 'Cancelled from mobile'),
                  'Order cancelled',
                )
              }
            />
          ) : null}
          {['collected', 'cancelled', 'failed', 'expired'].includes(order.status) ? (
            <Text variant="caption" color="muted" align="center">
              This order is closed.
            </Text>
          ) : null}
        </View>
      </View>

      <BottomSheet visible={verifySheet} title="Verify UPI payment" onClose={() => setVerifySheet(false)}>
        <Text variant="caption" color="secondary" style={styles.sheetIntro}>
          Confirm the UPI payment you received. The reference is recorded with the order; the customer's copy stays
          authoritative for the payment app.
        </Text>
        <TextInput
          label="Payment reference / UTR (optional)"
          value={txnReference}
          onChangeText={setTxnReference}
          placeholder="12-digit UTR"
          keyboardType="number-pad"
        />
        <View style={styles.sheetActions}>
          <Button label="Reject" variant="destructive" onPress={() => verifyPayment('reject')} style={{flex: 1}} disabled={busy} />
          <Button label="Verify" onPress={() => verifyPayment('verify')} style={{flex: 1}} loading={busy} />
        </View>
      </BottomSheet>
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
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  fileText: {
    flex: 1,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  errorCard: {
    marginTop: 16,
  },
  actions: {
    marginTop: 24,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    minWidth: 150,
  },
  sheetIntro: {
    marginBottom: 16,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
});
