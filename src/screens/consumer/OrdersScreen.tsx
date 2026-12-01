/**
 * Order history (B11): tabbed (active / completed / cancelled) order list
 * with search and pagination. Selecting an order opens live tracking.
 */
import React, {useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  OrderCard,
  Screen,
  SearchField,
  Tabs,
  TabItem,
} from '../../design-system';
import {useOrdersFeed, OrdersTab} from './useOrdersFeed';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerTabParamList, ConsumerStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<ConsumerTabParamList, 'Orders'>,
  NativeStackScreenProps<ConsumerStackParamList>
>;

const TABS: TabItem<OrdersTab>[] = [
  {value: 'active', label: 'Active'},
  {value: 'completed', label: 'Completed'},
  {value: 'cancelled', label: 'Cancelled'},
];

export function OrdersScreen({navigation}: Props) {
  const [tab, setTab] = useState<OrdersTab>('active');
  const [search, setSearch] = useState('');
  const feed = useOrdersFeed();

  useEffect(() => {
    feed.load(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const visible = search.trim() === ''
    ? feed.items
    : feed.items.filter(order =>
        `${order.reference} ${order.shopName}`.toLowerCase().includes(search.trim().toLowerCase()),
      );

  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <Tabs tabs={TABS} active={tab} onSelect={setTab} />
        <SearchField value={search} onChangeText={setSearch} placeholder="Search orders or shops" accessibilityLabel="Search your orders" />
      </View>
      <FlatList
        data={visible}
        keyExtractor={order => order.id}
        refreshing={feed.refreshing}
        onRefresh={feed.refresh}
        onEndReached={() => feed.loadMore()}
        onEndReachedThreshold={0.4}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          feed.phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={4} />
            </View>
          ) : feed.phase === 'error' ? (
            <ErrorState message={feed.error?.message ?? 'Could not load your orders.'} retryable onRetry={() => feed.load(tab)} />
          ) : (
            <EmptyState
              icon="receipt-long"
              title={search.trim() === '' ? 'No orders here yet' : 'No matching orders'}
              message={
                search.trim() === ''
                  ? tab === 'active'
                    ? 'Your current print orders will appear here.'
                    : tab === 'completed'
                      ? 'Completed orders will appear here.'
                      : 'Cancelled orders will appear here.'
                  : 'Try a different search.'
              }
            />
          )
        }
        renderItem={({item}) => (
          <OrderCard
            order={{
              id: item.id,
              reference: item.reference,
              shopName: item.shopName,
              status: item.status,
              paymentStatus: item.paymentStatus,
              documentCount: item.items.length,
              pageCount: item.items.reduce((sum, entry) => sum + (entry.pageCount ?? 0), 0),
              totalAmount: item.totalAmount ? `${item.totalAmount} ${item.currency ?? ''}`.trim() : null,
              updatedAt: item.updatedAt,
            }}
            onPress={() => navigation.navigate('OrderDetails', {orderId: item.id})}
          />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: 8,
    gap: 12,
  },
  listContent: {
    paddingBottom: 32,
    paddingTop: 8,
  },
  skeletonWrap: {
    marginTop: 8,
  },
});
