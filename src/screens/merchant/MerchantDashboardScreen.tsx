/**
 * Merchant dashboard (C1): today's counts across the order lifecycle,
 * verified revenue, device summary and quick links. Every number comes
 * from the merchant dashboard endpoint — none are computed client-side.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {
  Card,
  EmptyState,
  ErrorState,
  ListRow,
  PageLoading,
  Screen,
  StatusBadge,
  Text,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {merchantApi, MerchantDashboardSummary} from '../../services/api/merchant';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantTabParamList, MerchantStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MerchantTabParamList, 'MerchantDashboard'>,
  NativeStackScreenProps<MerchantStackParamList>
>;

const COUNT_LABELS: {key: keyof MerchantDashboardSummary['counts']; label: string; tone: 'warning' | 'info' | 'success' | 'danger' | 'neutral'}[] = [
  {key: 'pending', label: 'New', tone: 'warning'},
  {key: 'accepted', label: 'Accepted', tone: 'info'},
  {key: 'processing', label: 'Printing', tone: 'info'},
  {key: 'ready', label: 'Ready', tone: 'success'},
  {key: 'completed', label: 'Completed', tone: 'success'},
  {key: 'rejected', label: 'Rejected', tone: 'danger'},
  {key: 'cancelled', label: 'Cancelled', tone: 'neutral'},
];

export function MerchantDashboardScreen({navigation}: Props) {
  const theme = useTheme();
  const [summary, setSummary] = useState<MerchantDashboardSummary | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await merchantApi.getDashboard(services.api);
      setSummary(result);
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
    <Screen scroll={false}>
      <View style={styles.header}>
        <Text variant="title">Shop dashboard</Text>
        {summary?.shopOpen != null ? (
          <StatusBadge label={summary.shopOpen ? 'Open' : 'Closed'} tone={summary.shopOpen ? 'success' : 'neutral'} />
        ) : null}
      </View>
      {phase === 'loading' ? <PageLoading /> : null}
      {phase === 'error' ? (
        <ErrorState message={error ?? 'Could not load the dashboard.'} retryable onRetry={load} />
      ) : null}
      {phase === 'ready' && summary ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Card style={styles.revenueCard}>
            <Text variant="caption" color="muted">
              Today's verified revenue
            </Text>
            <Text variant="display" style={{color: theme.palette.merchant.steelBlue}}>
              {summary.revenueToday ?? '—'} {summary.currency ?? ''}
            </Text>
            <Text variant="micro" color="muted">
              Verified transactions only — pending payments are excluded.
            </Text>
          </Card>
          <View style={styles.grid}>
            {COUNT_LABELS.map(entry => (
              <Card key={entry.key} elevation="none" style={styles.gridCell}>
                <Text variant="caption" color="muted">
                  {entry.label}
                </Text>
                <Text variant="title">{summary.counts[entry.key] ?? '—'}</Text>
              </Card>
            ))}
          </View>
          <Card style={styles.linksCard}>
            <ListRow
              icon="receipt-long"
              label="Order queue"
              onPress={() => navigation.navigate('MerchantTabs', {screen: 'MerchantOrders'})}
            />
            <ListRow icon="storefront" label="Shop profile" onPress={() => navigation.navigate('MerchantShopProfile')} />
            <ListRow icon="request-quote" label="Pricing" onPress={() => navigation.navigate('MerchantPricing')} />
            <ListRow icon="insights" label="Analytics" onPress={() => navigation.navigate('MerchantAnalytics')} />
          </Card>
          {summary.devicesTotal != null ? (
            <Card elevation="none" style={styles.devicesCard}>
              <Text variant="body">
                Devices: {summary.devicesOnline ?? 0} online of {summary.devicesTotal} (device management arrives with
                the PrintEXE integration)
              </Text>
            </Card>
          ) : null}
        </ScrollView>
      ) : null}
      {phase === 'ready' && summary === null ? <EmptyState icon="storefront" title="No shop data yet" /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  content: {
    paddingBottom: 32,
  },
  revenueCard: {
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  gridCell: {
    width: '48%',
    flexGrow: 1,
    padding: 12,
  },
  linksCard: {
    paddingVertical: 4,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  devicesCard: {
    padding: 12,
  },
});
