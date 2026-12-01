/**
 * Merchant analytics (real contract, Phase 14.9): everything from
 * `GET /api/v1/shops/me/analytics` — verified revenue (paise), counts,
 * byStatus map, popular options, peak hour, 24-hour histogram.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {
  Card,
  EmptyState,
  ErrorState,
  PageLoading,
  Screen,
  Text,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {formatPaiseAsINR} from '../../services/api/saas/types';
import {merchantApi, MerchantAnalytics} from '../../services/api/saas/merchantApi';
import {getServices} from '../../services/registry';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantAnalytics'>;

export function MerchantAnalyticsScreen({navigation}: Props) {
  const theme = useTheme();
  const [analytics, setAnalytics] = useState<MerchantAnalytics | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      setAnalytics(await merchantApi.getAnalytics(services.api));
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

  const maxHour = Math.max(1, ...(analytics?.hours ?? [0]));

  return (
    <Screen>
      <TopAppBar title="Analytics" onBack={() => navigation.goBack()} />
      {phase === 'loading' ? <PageLoading /> : null}
      {phase === 'error' ? (
        <ErrorState message={error ?? 'Could not load analytics.'} retryable onRetry={load} />
      ) : null}
      {phase === 'ready' && analytics ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View style={styles.grid}>
            <Card elevation="none" style={styles.cell}>
              <Text variant="caption" color="muted">
                Verified revenue
              </Text>
              <Text variant="title">{formatPaiseAsINR(analytics.revenue.totalPaise)}</Text>
            </Card>
            <Card elevation="none" style={styles.cell}>
              <Text variant="caption" color="muted">
                Orders / paid
              </Text>
              <Text variant="title">
                {analytics.orderCount.total} / {analytics.orderCount.paid}
              </Text>
            </Card>
          </View>
          <Card elevation="none" style={styles.card}>
            <Text variant="subheading">Popular options</Text>
            <Text variant="caption" color="secondary">
              Color {analytics.popular.color} · B&W {analytics.popular.bw} · Duplex {analytics.popular.duplex} ·
              Simplex {analytics.popular.simplex}
            </Text>
            <Text variant="caption" color="muted">
              A4 {analytics.popular.a4} · A3 {analytics.popular.a3} · Other {analytics.popular.other}
              {analytics.peakHourUtc !== null ? ` · Peak hour (UTC) ${analytics.peakHourUtc}:00` : ''}
            </Text>
          </Card>
          <Text variant="subheading" style={styles.chartTitle}>
            Orders by hour (UTC)
          </Text>
          <Card elevation="none" style={styles.card}>
            <View style={styles.chart}>
              {analytics.hours.map((count, hour) => (
                <View
                  key={hour}
                  accessibilityLabel={`${hour}:00 UTC — ${count} orders`}
                  style={[
                    styles.bar,
                    {
                      height: Math.max(4, (count / maxHour) * 96),
                      backgroundColor: count > 0 ? theme.palette.merchant.steelBlue : theme.palette.border,
                    },
                  ]}
                />
              ))}
            </View>
          </Card>
          <Text variant="micro" color="muted" style={styles.note}>
            Figures cover the latest 200 orders, verified payments only — the server computes every number.
          </Text>
        </ScrollView>
      ) : null}
      {phase === 'ready' && !analytics ? <EmptyState icon="insights" title="No analytics yet" /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 32,
  },
  grid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  cell: {
    flex: 1,
    padding: 12,
  },
  card: {
    padding: 12,
    marginBottom: 8,
  },
  chartTitle: {
    marginTop: 16,
    marginBottom: 12,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 112,
  },
  bar: {
    flex: 1,
    borderRadius: 4,
  },
  note: {
    marginTop: 8,
  },
});
