/**
 * Notifications center (B12): server-recorded notifications with
 * read/unread states, mark-all-read, and deep links to the related
 * order. Push delivery additionally needs FCM credentials (documented).
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  ListSkeleton,
  Screen,
  Text,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {notificationsApi, NotificationItem} from '../../services/api/notifications';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerTabParamList, ConsumerStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<ConsumerTabParamList, 'Notifications'>,
  NativeStackScreenProps<ConsumerStackParamList>
>;

const KIND_ICONS = {
  order_accepted: 'check-circle',
  order_rejected: 'cancel',
  printing_started: 'print',
  printing_completed: 'done-all',
  order_ready: 'task-alt',
  payment_update: 'payments',
  refund_update: 'currency-exchange',
  account: 'person',
  unknown: 'notifications',
} as const;

export function NotificationsScreen({navigation}: Props) {
  const theme = useTheme();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const page = await notificationsApi.listNotifications(services.api, {limit: 50});
      setItems(page.items);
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

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const markAllRead = useCallback(async () => {
    try {
      const services = getServices();
      await notificationsApi.markAllRead(services.api);
      setItems(prev => prev.map(item => ({...item, read: true})));
    } catch (e) {
      setError(toAppError(e).message);
    }
  }, []);

  const openNotification = useCallback(
    async (item: NotificationItem) => {
      if (!item.read) {
        try {
          const services = getServices();
          await notificationsApi.markRead(services.api, item.id);
          setItems(prev => prev.map(entry => (entry.id === item.id ? {...entry, read: true} : entry)));
        } catch {
          // Opening the destination is more important than the read flag.
        }
      }
      if (item.orderId) {
        navigation.navigate('OrderDetails', {orderId: item.orderId});
      }
    },
    [navigation],
  );

  const unreadCount = items.filter(item => !item.read).length;

  return (
    <Screen scroll={false}>
      <View style={styles.headerRow}>
        <Text variant="heading">Alerts</Text>
        {unreadCount > 0 ? (
          <Button label={`Mark all read (${unreadCount})`} variant="ghost" onPress={markAllRead} block={false} />
        ) : null}
      </View>
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        refreshing={refreshing}
        onRefresh={refresh}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={4} />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load notifications.'} retryable onRetry={load} />
          ) : (
            <EmptyState
              icon="notifications-none"
              title="No notifications"
              message="Order updates and payment alerts will appear here."
            />
          )
        }
        renderItem={({item}) => (
          <Card
            onPress={() => openNotification(item)}
            accessibilityLabel={`${item.read ? 'Read' : 'Unread'}: ${item.title}`}
            style={[styles.item, !item.read ? {backgroundColor: theme.palette.brandFaint} : null]}>
            <View style={styles.itemRow}>
              <MaterialIcons
                name={KIND_ICONS[item.kind] ?? 'notifications'}
                size={22}
                color={item.read ? theme.palette.inkMuted : theme.palette.brand.primary}
              />
              <View style={styles.itemBody}>
                <Text variant="subheading" numberOfLines={1}>
                  {item.title}
                </Text>
                <Text variant="caption" color="secondary" numberOfLines={2}>
                  {item.body}
                </Text>
                <Text variant="micro" color="muted">
                  {item.createdAt}
                </Text>
              </View>
              {!item.read ? <View style={[styles.dot, {backgroundColor: theme.palette.brand.primary}]} /> : null}
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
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
  item: {
    marginBottom: 8,
    padding: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  itemBody: {
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
