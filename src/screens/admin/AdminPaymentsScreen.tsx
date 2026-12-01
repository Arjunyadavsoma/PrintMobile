/**
 * Admin payments (real contract, Phase 14.11): there is NO admin payments
 * endpoint in the SaaS — payment state surfaces on admin orders. This screen
 * shows paid orders with their payment references (the real available
 * data); nothing is invented.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {Card, EmptyState, ErrorState, ListSkeleton, Screen, StatusBadge, Text, TopAppBar} from '../../design-system';
import {toAppError} from '../../core/errors';
import {formatPaiseAsINR} from '../../services/api/saas/types';
import {adminApi, AdminOrderRecord} from '../../services/api/saas/adminApi';
import {getServices} from '../../services/registry';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AdminStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminPayments'>;

export function AdminPaymentsScreen({navigation}: Props) {
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await adminApi.listOrders(services.api, {limit: 100});
      setOrders(result.orders.filter(order => order.paidAt !== null));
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
      <TopAppBar title="Paid orders" onBack={() => navigation.goBack()} />
      <Text variant="caption" color="muted" style={styles.intro}>
        Platform payments monitoring — paid orders with their server-verified references. (The SaaS has no separate
        admin payments endpoint; paid orders carry the payment truth.)
      </Text>
      <FlatList
        data={orders}
        keyExtractor={order => order.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}><ListSkeleton rows={5} /></View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load payments.'} retryable onRetry={load} />
          ) : (
            <EmptyState icon="payments" title="No paid orders yet" message="Paid orders will appear here." />
          )
        }
        renderItem={({item}) => (
          <Card elevation="none" style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text variant="body" numberOfLines={1}>{item.shopName}</Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {formatPaiseAsINR(item.totalAmountPaise)} · {item.paymentProvider ?? 'manual'}
                  {item.paymentTxnId ? ` · ${item.paymentTxnId}` : ''} · paid {item.paidAt}
                </Text>
              </View>
              <StatusBadge label="paid" tone="success" />
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {marginBottom: 12},
  list: {paddingBottom: 32},
  skeletonWrap: {marginTop: 8},
  card: {marginBottom: 8},
  row: {flexDirection: 'row', alignItems: 'center', gap: 8},
  rowText: {flex: 1},
});
