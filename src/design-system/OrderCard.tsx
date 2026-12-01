/**
 * Order card for consumer and merchant list surfaces.
 */
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Card} from './Card';
import {StatusBadge} from './StatusBadge';
import {Text} from './Text';
import {orderStatusTone} from './status';
import {OrderStatus, normalizeOrderStatus} from '../core/types';

export interface OrderCardData {
  id: string;
  /** Human-friendly reference, e.g. "#PRX-1024". */
  reference: string;
  shopName: string;
  status: unknown;
  paymentStatus?: unknown;
  documentCount?: number;
  pageCount?: number;
  totalAmount?: string | null;
  updatedAt: string;
}

export function OrderCard({order, onPress}: {order: OrderCardData; onPress: () => void}) {
  const status = normalizeOrderStatus(order.status);
  const statusLabel = status === 'unknown' ? 'Status unavailable' : ORDER_STATUS_LABELS[status];
  return (
    <Card onPress={onPress} accessibilityLabel={`Order ${order.reference} at ${order.shopName}`} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Text variant="subheading">{order.shopName}</Text>
          <Text variant="caption" color="muted">
            {order.reference} · {order.updatedAt}
          </Text>
        </View>
        <Text variant="subheading">{order.totalAmount ?? ''}</Text>
      </View>
      <View style={styles.badgeRow}>
        <StatusBadge label={statusLabel} tone={orderStatusTone(status)} />
        {order.documentCount != null && order.pageCount != null ? (
          <Text variant="caption" color="muted" style={styles.detail}>
            {order.documentCount} file{order.documentCount === 1 ? '' : 's'} · {order.pageCount} pages
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'New',
  accepted: 'Accepted',
  processing: 'Printing',
  ready: 'Ready',
  completed: 'Completed',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleWrap: {
    flex: 1,
    marginRight: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  detail: {
    textAlign: 'right',
  },
});
