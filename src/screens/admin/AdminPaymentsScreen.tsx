/**
 * Payments and disputes (D5): read-only monitoring of payment records
 * with refund status. Refunds and dispute resolution are executed on the
 * platform console — nothing is triggered from the app.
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
import {paymentStatusTone} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {adminApi, AdminPaymentRecord} from '../../services/api/admin';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AdminStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminPayments'>;

export function AdminPaymentsScreen({navigation}: Props) {
  const [search, setSearch] = useState('');
  const [payments, setPayments] = useState<AdminPaymentRecord[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await adminApi.listPayments(services.api, {
        search: search.trim() === '' ? undefined : search.trim(),
      });
      setPayments(result);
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
      <TopAppBar title="Payments & disputes" onBack={() => navigation.goBack()} />
      <SearchField value={search} onChangeText={setSearch} placeholder="Search payments" accessibilityLabel="Search payments" />
      <FlatList
        data={payments}
        keyExtractor={payment => payment.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={5} />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load payments.'} retryable onRetry={load} />
          ) : (
            <EmptyState icon="payments" title="No payments match" message="Adjust the search." />
          )
        }
        renderItem={({item}) => (
          <Card elevation="none" style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text variant="body" numberOfLines={1}>
                  {item.orderReference ?? item.id} · {item.amount ?? '—'} {item.currency ?? ''}
                </Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {item.method ?? 'Method unknown'} · {item.createdAt ?? '—'}
                  {item.refundStatus ? ` · refund: ${item.refundStatus}` : ''}
                </Text>
              </View>
              <StatusBadge
                label={item.status === 'unknown' ? 'Payment unknown' : item.status}
                tone={paymentStatusTone(item.status)}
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
