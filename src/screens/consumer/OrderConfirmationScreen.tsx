/**
 * Order confirmation (B9): success is shown ONLY from the server's
 * verified order record — a pending payment renders as pending, never as
 * success.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  Button,
  Card,
  Divider,
  PageLoading,
  Screen,
  StatusBadge,
  Text,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {paymentStatusTone, orderStatusTone} from '../../design-system';
import {getServices} from '../../services/registry';
import {ordersApi, Order} from '../../services/api/orders';
import {useOrderDraftStore} from '../../stores/orderDraft';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'OrderConfirmation'>;

export function OrderConfirmationScreen({navigation, route}: Props) {
  const theme = useTheme();
  const orderId = route.params?.orderId ?? '';
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const resetDraft = useOrderDraftStore(s => s.reset);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await ordersApi.getOrder(services.api, orderId);
      setOrder(result);
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
    }
  }, [orderId]);

  useEffect(() => {
    load();
    // The draft that became this order is complete.
    resetDraft();
  }, [load, resetDraft]);

  const paymentSucceeded = order?.paymentStatus === 'succeeded';

  return (
    <Screen>
      <TopAppBar title="Order" onBack={() => navigation.goBack()} />
      {!order && !error ? <PageLoading /> : null}
      {error ? (
        <Card elevation="none" style={[styles.card, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
          <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
            {error}
          </Text>
          <Button label="Try again" variant="secondary" onPress={load} style={styles.action} />
        </Card>
      ) : null}
      {order ? (
        <View>
          <View style={styles.iconWrap}>
            <MaterialIcons
              name={paymentSucceeded ? 'check-circle' : 'schedule'}
              size={56}
              color={paymentSucceeded ? theme.palette.semantic.success : theme.palette.semantic.warning}
            />
          </View>
          <Text variant="title" align="center">
            {paymentSucceeded ? 'Payment successful' : 'Payment is being confirmed'}
          </Text>
          <Text variant="body" color="secondary" align="center" style={styles.subtitle}>
            {paymentSucceeded
              ? 'The shop has received your order and payment.'
              : 'The server has not confirmed the payment yet. Your order is saved — check again in a moment.'}
          </Text>
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text variant="caption" color="muted">
                Order
              </Text>
              <Text variant="body">{order.reference}</Text>
            </View>
            <View style={styles.row}>
              <Text variant="caption" color="muted">
                Shop
              </Text>
              <Text variant="body">{order.shopName}</Text>
            </View>
            <View style={styles.row}>
              <Text variant="caption" color="muted">
                Amount
              </Text>
              <Text variant="body">
                {order.totalAmount ?? '—'} {order.currency ?? ''}
              </Text>
            </View>
            <Divider />
            <View style={styles.badgeRow}>
              <StatusBadge label={order.status === 'unknown' ? 'Status unavailable' : order.status} tone={orderStatusTone(order.status)} />
              <StatusBadge
                label={order.paymentStatus === 'unknown' ? 'Payment unknown' : `Payment ${order.paymentStatus}`}
                tone={paymentStatusTone(order.paymentStatus)}
              />
            </View>
            {order.items.length > 0 ? (
              <View>
                <Divider />
                <Text variant="caption" color="muted" style={styles.filesTitle}>
                  {order.items.length} document{order.items.length === 1 ? '' : 's'}
                </Text>
                {order.items.map(item => (
                  <Text key={item.documentId} variant="caption" color="secondary" numberOfLines={1}>
                    • {item.fileName} — {item.pageCount ?? '…'} pages
                  </Text>
                ))}
              </View>
            ) : null}
          </Card>
          <Button
            label="Track this order"
            onPress={() => navigation.replace('OrderDetails', {orderId: order.id})}
            style={styles.action}
          />
          <Button
            label="Done"
            variant="secondary"
            onPress={() => {
              navigation.popToTop();
              navigation.navigate('ConsumerTabs', {screen: 'Home'});
            }}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 12,
  },
  subtitle: {
    marginBottom: 16,
  },
  card: {
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 12,
  },
  filesTitle: {
    marginTop: 12,
    marginBottom: 4,
  },
  action: {
    marginBottom: 12,
  },
});
