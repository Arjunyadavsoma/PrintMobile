/** Admin shops (real contract, Phase 14.11): GET /api/v1/admin/shops. */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {Card, EmptyState, ErrorState, ListSkeleton, Screen, SearchField, StatusBadge, Text, TopAppBar} from '../../design-system';
import {toAppError} from '../../core/errors';
import {formatPaiseAsINR} from '../../services/api/saas/types';
import {adminApi, AdminShopRecord} from '../../services/api/saas/adminApi';
import {getServices} from '../../services/registry';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AdminStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminShops'>;

export function AdminShopsScreen({navigation}: Props) {
  const [search, setSearch] = useState('');
  const [shops, setShops] = useState<AdminShopRecord[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await adminApi.listShops(services.api, {limit: 100});
      setShops(result.shops);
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

  const visible = search.trim() === '' ? shops : shops.filter(shop => `${shop.name} ${shop.slug} ${shop.ownerEmail}`.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <Screen scroll={false}>
      <TopAppBar title="Shops" onBack={() => navigation.goBack()} />
      <SearchField value={search} onChangeText={setSearch} placeholder="Search shops or owners" accessibilityLabel="Search shops" />
      <FlatList
        data={visible}
        keyExtractor={shop => shop.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}><ListSkeleton rows={5} /></View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load shops.'} retryable onRetry={load} />
          ) : (
            <EmptyState icon="storefront" title="No shops match" message="Adjust the search." />
          )
        }
        renderItem={({item}) => (
          <Card elevation="none" style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text variant="body" numberOfLines={1}>{item.name}</Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {item.slug} · {item.ownerEmail} · {item.stats.orderCount} orders · {item.stats.agentsOnline}/{item.stats.agentsTotal} agents
                </Text>
                <Text variant="caption" color="secondary" numberOfLines={1}>
                  B&W A4 {formatPaiseAsINR(item.pricingSummaries.bwA4PerPage)}/page · paid {formatPaiseAsINR(item.stats.paidSalesPaise)}
                </Text>
              </View>
              <StatusBadge label={item.isActive ? 'Active' : 'Inactive'} tone={item.isActive ? 'success' : 'neutral'} />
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
