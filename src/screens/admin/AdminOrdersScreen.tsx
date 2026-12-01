/**
 * Order administration (D4): global read-only order monitoring with search.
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
  TopAppBar,
} from '../../design-system';
import {orderStatusTone, paymentStatusTone} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {adminApi, AdminOrderRecord} from '../../services/api/admin';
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
      const result = await adminApi.listOrders(services.api, {
        search: search.trim() === '' ? undefined : search.trim(),
      });
      setOrders(result);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <Screen scroll={false}>
      <TopAppBar title="Orders" onBack={() => navigation.goBack()} />
      <SearchField value={search} onChangeText={setSearch} placeholder="Search order references" accessibilityLabel="Search orders" />
      <FlatList
        data={orders}
        keyExtractor={order => order.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={5} />
            </View>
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
                <Text variant="body" numberOfLines={1}>
                  {item.reference} · {item.shopName}
                </Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {item.customerName ?? 'Customer unknown'} · {item.createdAt ?? '—'} ·{' '}
                  {item.totalAmount ?? '—'} {item.currency ?? ''}
                </Text>
              </View>
              <StatusBadge label={item.status === 'unknown' ? 'Status unknown' : item.status} tone={orderStatusTone(item.status)} />
              <StatusBadge
                label={item.paymentStatus === 'unknown' ? 'Payment unknown' : item.paymentStatus}
                tone={paymentStatusTone(item.paymentStatus)}
              />
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingTop: 12,
    paddingBottom: 32,
  },
  skeletonWrap: {
    marginTop: 8,
  },
  card: {
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowText: {
    flex: 1,
  },
});
