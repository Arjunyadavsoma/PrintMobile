/**
 * Merchant analytics (C9): verified revenue, order volume, AOV and job
 * counts over a selectable date range. All numbers come from the
 * analytics endpoint; empty ranges render an honest empty state.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {
  Card,
  EmptyState,
  ErrorState,
  FilterChip,
  PageLoading,
  Screen,
  Text,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {merchantApi, MerchantAnalytics} from '../../services/api/merchant';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantAnalytics'>;

const RANGE_PRESETS = [
  {label: '7 days', days: 7},
  {label: '30 days', days: 30},
  {label: '90 days', days: 90},
] as const;

function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

export function MerchantAnalyticsScreen({navigation}: Props) {
  const theme = useTheme();
  const [rangeDays, setRangeDays] = useState<number>(30);
  const [analytics, setAnalytics] = useState<MerchantAnalytics | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await merchantApi.getAnalytics(services.api, {
        from: isoDaysAgo(rangeDays),
        to: new Date().toISOString().slice(0, 10),
      });
      setAnalytics(result);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, [rangeDays]);

  useEffect(() => {
    load();
  }, [load]);

  const maxOrders = Math.max(1, ...(analytics?.series.map(point => point.orders) ?? [0]));

  return (
    <Screen>
      <TopAppBar title="Analytics" onBack={() => navigation.goBack()} />
      <View style={styles.chips}>
        {RANGE_PRESETS.map(preset => (
          <FilterChip
            key={preset.days}
            label={preset.label}
            selected={rangeDays === preset.days}
            onToggle={() => setRangeDays(preset.days)}
          />
        ))}
      </View>
      {phase === 'loading' ? <PageLoading /> : null}
      {phase === 'error' ? (
        <ErrorState message={error ?? 'Could not load analytics.'} retryable onRetry={load} />
      ) : null}
      {phase === 'ready' && analytics ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View style={styles.grid}>
            <Card elevation="none" style={styles.cell}>
              <Text variant="caption" color="muted">
                Orders
              </Text>
              <Text variant="title">{analytics.orderCount ?? '—'}</Text>
            </Card>
            <Card elevation="none" style={styles.cell}>
              <Text variant="caption" color="muted">
                Verified revenue
              </Text>
              <Text variant="title">
                {analytics.revenue ?? '—'} {analytics.currency ?? ''}
              </Text>
            </Card>
            <Card elevation="none" style={styles.cell}>
              <Text variant="caption" color="muted">
                Average order
              </Text>
              <Text variant="title">{analytics.avgOrderValue ?? '—'}</Text>
            </Card>
            <Card elevation="none" style={styles.cell}>
              <Text variant="caption" color="muted">
                Completed / pending / rejected
              </Text>
              <Text variant="title">
                {analytics.completedJobs ?? '—'} / {analytics.pendingJobs ?? '—'} / {analytics.rejectedJobs ?? '—'}
              </Text>
            </Card>
          </View>
          <Text variant="subheading" style={styles.chartTitle}>
            Order volume
          </Text>
          {analytics.series.length === 0 ? (
            <EmptyState icon="insights" title="No data in this range" message="Orders in the selected period will appear here." />
          ) : (
            <Card elevation="none" style={styles.chartCard}>
              <View style={styles.chart}>
                {analytics.series.map(point => (
                  <View
                    key={point.date}
                    accessibilityLabel={`${point.date}: ${point.orders} orders`}
                    style={[
                      styles.bar,
                      {
                        height: Math.max(4, (point.orders / maxOrders) * 96),
                        backgroundColor: point.orders > 0 ? theme.palette.merchant.steelBlue : theme.palette.border,
                      },
                    ]}
                  />
                ))}
              </View>
              <Text variant="micro" color="muted" align="center">
                {analytics.from} → {analytics.to}
              </Text>
            </Card>
          )}
          <Text variant="micro" color="muted" style={styles.note}>
            Revenue figures include only server-verified payments; pending or failed payments are excluded.
          </Text>
        </ScrollView>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  content: {
    paddingBottom: 32,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  cell: {
    width: '48.5%',
    flexGrow: 1,
    padding: 12,
  },
  chartTitle: {
    marginTop: 16,
    marginBottom: 12,
  },
  chartCard: {
    padding: 12,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 112,
    marginBottom: 8,
  },
  bar: {
    flex: 1,
    borderRadius: 4,
  },
  note: {
    marginTop: 8,
  },
});
