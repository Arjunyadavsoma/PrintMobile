/** Admin orders (real contract, Phase 14.11): GET /api/v1/admin/orders. */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {Card, EmptyState, ErrorState, ListSkeleton, Screen, SearchField, StatusBadge, Text, TopAppBar} from '../../design-system';
import {toAppError} from '../../core/errors';
import {formatPaiseAsINR, normalizeOrderStatus} from '../../services/api/saas/types';
import {adminApi, AdminOrderRecord} from '../../services/api/saas/adminApi';
import {getServices} from '../../services/registry';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AdminStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminOrders'>;

export function AdminOrdersScreen({navigation}: Props) {
  const [search, setSearch] = useState('');
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await adminApi.listOrders(services.api, {limit: 50});
      setOrders(result.orders);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  const visible = search.trim() === '' ? orders : orders.filter(order => `${order.shopName} ${order.customerToken} ${order.paymentTxnId ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <Screen scroll={false}>
      <TopAppBar title="Orders" onBack={() => navigation.goBack()} />
      <SearchField value={search} onChangeText={setSearch} placeholder="Search shop or transaction" accessibilityLabel="Search orders" />
      <FlatList
        data={visible}
        keyExtractor={order => order.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}><ListSkeleton rows={5} /></View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load orders.'} retryable onRetry={load} />
          ) : (
            <EmptyState icon="receipt-long" title="No orders match" message="Adjust the search." />
          )
        }
        renderItem={({item}) => (
          <Card elevation="none" style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text variant="body" numberOfLines={1}>{item.shopName}</Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  token {item.customerToken.slice(0, 8)}… · {formatPaiseAsINR(item.totalAmountPaise)} · {item.createdAt}
                  {item.paidAt ? ' · paid' : ''}
                  {item.paymentProvider ? ` · ${item.paymentProvider}` : ''}
                </Text>
              </View>
              <StatusBadge
                label={normalizeOrderStatus(item.status)}
                tone={item.status === 'collected' || item.status === 'ready' ? 'success' : item.status === 'cancelled' || item.status === 'failed' ? 'danger' : item.status === 'awaiting_payment' ? 'warning' : 'info'}
              />
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {paddingTop: 12, paddingBottom: 32},
  skeletonWrap: {marginTop: 8},
  card: {marginBottom: 8},
  row: {flexDirection: 'row', alignItems: 'center', gap: 8},
  rowText: {flex: 1},
});
