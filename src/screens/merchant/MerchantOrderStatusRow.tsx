/** One status row with its server count, linking into the queue tab. */
import React from 'react';
import {StyleSheet, TouchableHighlight, View} from 'react-native';
import {Text} from '../../design-system';
import {StatusBadge} from '../../design-system';
import {OrderStatus} from '../../services/api/saas/types';

const LABELS: Partial<Record<OrderStatus, string>> = {
  awaiting_payment: 'Awaiting payment',
  payment_submitted: 'Payment under review',
  paid: 'Paid',
  queued: 'Queued',
  printing: 'Printing',
  partially_printed: 'Partially printed',
  ready: 'Ready for pickup',
  collected: 'Collected',
  cancelled: 'Cancelled',
  failed: 'Failed',
};

export function MerchantOrderStatusRow({
  status,
  count,
  onPress,
}: {
  status: OrderStatus;
  count: number;
  onPress: () => void;
}) {
  return (
    <TouchableHighlight onPress={onPress} underlayColor="#00000010" style={styles.row}>
      <View style={styles.inner}>
        <Text variant="body" style={styles.label}>
          {LABELS[status] ?? status}
        </Text>
        <StatusBadge label={String(count)} tone={orderStatusToneForStatus(status)} />
      </View>
    </TouchableHighlight>
  );
}

function orderStatusToneForStatus(status: OrderStatus) {
  if (status === 'ready' || status === 'collected' || status === 'paid') {
    return 'success' as const;
  }
  if (status === 'cancelled' || status === 'failed') {
    return 'danger' as const;
  }
  if (status === 'awaiting_payment' || status === 'payment_submitted') {
    return 'warning' as const;
  }
  return 'info' as const;
}

const styles = StyleSheet.create({
  row: {
    borderRadius: 8,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  label: {
    flex: 1,
  },
});
