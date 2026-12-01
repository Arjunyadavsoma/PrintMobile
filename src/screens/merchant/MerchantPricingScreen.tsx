/**
 * Payment events (replaces the legacy pricing editor, Phase 14.9):
 * `GET /api/v1/shops/me/payment-events` — gateway webhook outcomes with
 * signature validity. The pricing RULES themselves are configured in the
 * shop's web dashboard (pricingConfig) — no mobile pricing-rule editor
 * exists in the real API, and none is faked.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {
  Card,
  EmptyState,
  ErrorState,
  ListSkeleton,
  Screen,
  StatusBadge,
  Text,
  TopAppBar,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {formatPaiseAsINR} from '../../services/api/saas/types';
import {merchantApi} from '../../services/api/saas/merchantApi';
import {getServices} from '../../services/registry';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantPricing'>;

interface PaymentEventRow {
  id: string;
  eventType: string;
  provider: string;
  processingStatus: string;
  signatureValid: boolean;
  receivedAt: string;
  amountPaise: number | null;
  orderNumber: string | null;
}

export function MerchantPricingScreen({navigation}: Props) {
  const [events, setEvents] = useState<PaymentEventRow[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const rows = (await merchantApi.listPaymentEvents(services.api)) as unknown as PaymentEventRow[];
      setEvents(rows);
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
    <Screen>
      <TopAppBar title="Payment events" onBack={() => navigation.goBack()} />
      <Text variant="caption" color="muted" style={styles.intro}>
        Gateway webhook outcomes recorded by the server. Pricing rules are managed in the shop's web dashboard.
      </Text>
      <FlatList
        data={events}
        keyExtractor={event => event.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={4} />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load payment events.'} retryable onRetry={load} />
          ) : (
            <EmptyState icon="payments" title="No gateway events yet" message="Webhook events from payment providers will appear here." />
          )
        }
        renderItem={({item}) => (
          <Card elevation="none" style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text variant="body" numberOfLines={1}>
                  {item.eventType} · {item.provider}
                </Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {item.receivedAt}
                  {item.orderNumber ? ` · order #${item.orderNumber}` : ''}
                  {item.amountPaise !== null ? ` · ${formatPaiseAsINR(item.amountPaise)}` : ''}
                </Text>
              </View>
              <StatusBadge
                label={item.signatureValid ? 'signed' : 'bad signature'}
                tone={item.signatureValid ? 'success' : 'danger'}
              />
              <StatusBadge label={item.processingStatus} tone={item.processingStatus === 'processed' ? 'success' : 'warning'} />
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginBottom: 12,
  },
  list: {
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
