/**
 * Merchant order queue (C2): status tabs in lifecycle order, order cards
 * with prominent primary actions, honest per-tab empty states.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  ListSkeleton,
  OrderCard,
  Screen,
  StatusBadge,
  Tabs,
  TabItem,
  Text,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {merchantApi, MerchantOrder} from '../../services/api/merchant';
import {ORDER_QUEUE_TABS, ORDER_STATUS_LABELS} from '../../design-system';
import {normalizeOrderStatus} from '../../core/types';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantTabParamList, MerchantStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MerchantTabParamList, 'MerchantOrders'>,
  NativeStackScreenProps<MerchantStackParamList>
>;

type QueueTab = (typeof ORDER_QUEUE_TABS)[number];

const TABS: TabItem<QueueTab>[] = ORDER_QUEUE_TABS.map(status => ({
  value: status,
  label: status === 'all' ? 'All' : ORDER_STATUS_LABELS[status],
}));

export function MerchantOrdersScreen({navigation}: Props) {
  const [tab, setTab] = useState<QueueTab>('pending');
  const [items, setItems] = useState<MerchantOrder[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);


  const load = useCallback(async () => {
    try {
      const services = getServices();
      const page = await merchantApi.listOrders(services.api, {status: tab, limit: 30});
      setItems(page.items);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <Text variant="title">Order queue</Text>
        <Button label="Refresh" variant="ghost" icon="refresh" onPress={refresh} block={false} />
      </View>
      <Tabs tabs={TABS} active={tab} onSelect={setTab} />
      <FlatList
        data={items}
        keyExtractor={order => order.id}
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={4} />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load orders.'} retryable onRetry={load} />
          ) : (
            <EmptyState
              icon="inbox"
              title="No orders in this view"
              message={tab === 'pending' ? 'New orders will appear here as customers place them.' : 'Nothing in this state right now.'}
            />
          )
        }
        renderItem={({item}) => {
          const status = normalizeOrderStatus(item.status);
          const primaryAction = () => {
            switch (status) {
              case 'pending':
                return {label: 'Review order', tone: 'primary' as const};
              case 'accepted':
                return {label: 'Start printing', tone: 'primary' as const};
              case 'processing':
                return {label: 'Mark ready', tone: 'primary' as const};
              case 'ready':
                return {label: 'Mark completed', tone: 'primary' as const};
              default:
                return null;
            }
          };
          const action = primaryAction();
          return (
            <Card style={styles.orderCard}>
              <OrderCard
                order={{
                  id: item.id,
                  reference: item.reference,
                  shopName: item.customerName ?? 'Customer',
                  status: item.status,
                  paymentStatus: item.paymentStatus,
                  documentCount: item.items.length,
                  pageCount: item.items.reduce((sum, entry) => sum + (entry.pageCount ?? 0), 0),
                  totalAmount: item.totalAmount ? `${item.totalAmount} ${item.currency ?? ''}`.trim() : null,
                  updatedAt: item.updatedAt,
                }}
                onPress={() => navigation.navigate('MerchantOrderDetails', {orderId: item.id})}
              />
              <Divider />
              <View style={styles.actionRow}>
                {status === 'pending' ? <StatusBadge label="Needs review" tone="warning" /> : null}
                {action ? (
                  <Button
                    label={action.label}
                    variant={action.tone}
                    block={false}
                    onPress={() => navigation.navigate('MerchantOrderDetails', {orderId: item.id})}
                  />
                ) : null}
              </View>
            </Card>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listContent: {
    paddingBottom: 32,
    paddingTop: 8,
  },
  skeletonWrap: {
    marginTop: 8,
  },
  orderCard: {
    padding: 12,
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
  },
});
