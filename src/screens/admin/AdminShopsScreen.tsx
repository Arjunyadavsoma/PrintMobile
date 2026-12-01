/**
 * Shop administration (D2): shop list with search and filters, and
 * verification/suspension actions (backend-enforced) with confirmation.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
  ConfirmationDialog,
  Divider,
  EmptyState,
  ErrorState,
  ListSkeleton,
  Screen,
  SearchField,
  StatusBadge,
  Text,
  TopAppBar,
  useSnackbar,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {adminApi, AdminShop} from '../../services/api/admin';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AdminStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminShops'>;

type StatusFilter = 'all' | 'verified' | 'unverified' | 'suspended';

const FILTERS: {value: StatusFilter; label: string}[] = [
  {value: 'all', label: 'All'},
  {value: 'verified', label: 'Verified'},
  {value: 'unverified', label: 'Unverified'},
  {value: 'suspended', label: 'Suspended'},
];

export function AdminShopsScreen({navigation}: Props) {
  const {show: showSnackbar} = useSnackbar();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [shops, setShops] = useState<AdminShop[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{shop: AdminShop; action: 'verify' | 'unverify' | 'suspend' | 'unsuspend'} | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await adminApi.listShops(services.api, {
        search: search.trim() === '' ? undefined : search.trim(),
        status: filter,
      });
      setShops(result);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, [filter, search]);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  const runAction = async () => {
    if (!confirmAction) {
      return;
    }
    const {shop, action} = confirmAction;
    setConfirmAction(null);
    setBusy(true);
    try {
      const services = getServices();
      if (action === 'verify' || action === 'unverify') {
        await adminApi.setShopVerification(services.api, shop.id, action === 'verify');
      } else {
        await adminApi.setShopSuspension(services.api, shop.id, action === 'suspend');
      }
      showSnackbar('Shop updated.', 'success');
      load();
    } catch (e) {
      showSnackbar(toAppError(e).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll={false}>
      <TopAppBar title="Shops" onBack={() => navigation.goBack()} />
      <SearchField value={search} onChangeText={setSearch} placeholder="Search shops" accessibilityLabel="Search shops" />
      <View style={styles.filters}>
        {FILTERS.map(option => (
          <Button
            key={option.value}
            label={option.label}
            variant={filter === option.value ? 'primary' : 'secondary'}
            onPress={() => setFilter(option.value)}
            block={false}
            style={styles.filterButton}
          />
        ))}
      </View>
      <FlatList
        data={shops}
        keyExtractor={shop => shop.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={4} />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load shops.'} retryable onRetry={load} />
          ) : (
            <EmptyState icon="storefront" title="No shops match" message="Adjust the search or filter." />
          )
        }
        renderItem={({item}) => (
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderText}>
                <Text variant="subheading" numberOfLines={1}>
                  {item.name}
                </Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {item.city ?? '—'} · {item.orderCount ?? 0} orders
                </Text>
              </View>
              {item.suspended ? (
                <StatusBadge label="Suspended" tone="danger" />
              ) : item.verified ? (
                <StatusBadge label="Verified" tone="success" />
              ) : (
                <StatusBadge label="Unverified" tone="warning" />
              )}
            </View>
            <Divider />
            <View style={styles.actions}>
              <Button
                label={item.verified ? 'Unverify' : 'Verify'}
                variant={item.verified ? 'secondary' : 'primary'}
                onPress={() => setConfirmAction({shop: item, action: item.verified ? 'unverify' : 'verify'})}
                block={false}
                style={styles.actionButton}
                disabled={busy}
              />
              <Button
                label={item.suspended ? 'Reinstate' : 'Suspend'}
                variant={item.suspended ? 'secondary' : 'destructive'}
                onPress={() => setConfirmAction({shop: item, action: item.suspended ? 'unsuspend' : 'suspend'})}
                block={false}
                style={styles.actionButton}
                disabled={busy}
              />
            </View>
          </Card>
        )}
      />
      <ConfirmationDialog
        visible={confirmAction !== null}
        title={confirmAction?.action === 'suspend' ? 'Suspend this shop?' : 'Confirm shop change'}
        message={
          confirmAction?.action === 'suspend'
            ? `${confirmAction?.shop.name} will stop receiving orders until reinstated.`
            : confirmAction?.action === 'unsuspend'
              ? `${confirmAction?.shop.name} will receive orders again.`
              : confirmAction?.action === 'verify'
                ? `${confirmAction?.shop.name} will be marked as verified.`
                : `${confirmAction?.shop.name} will be marked as unverified.`
        }
        confirmLabel={confirmAction?.action === 'suspend' ? 'Suspend' : 'Confirm'}
        destructive={confirmAction?.action === 'suspend'}
        loading={busy}
        onConfirm={runAction}
        onDismiss={() => setConfirmAction(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 12,
  },
  filterButton: {
    minHeight: 40,
  },
  list: {
    paddingBottom: 32,
  },
  skeletonWrap: {
    marginTop: 8,
  },
  card: {
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardHeaderText: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
  },
  actionButton: {
    flex: 1,
    minWidth: 120,
  },
});
