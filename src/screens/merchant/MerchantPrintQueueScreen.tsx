/**
 * Printing queue (C5): print jobs per device, with the state distinctions
 * the brief requires — dispatched ≠ device-acknowledged ≠ printing ≠
 * completed, and uncertain outcomes shown as uncertain (never resolved
 * into success or failure by the app).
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
import {getServices} from '../../services/registry';
import {devicesApi, PrintJob} from '../../services/api/devices';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantPrintQueue'>;

const STATE_LABELS: Record<string, string> = {
  waiting: 'Waiting',
  dispatched: 'Sent to device',
  'device-acknowledged': 'Accepted by device',
  printing: 'Printing',
  completed: 'Printed',
  failed: 'Failed',
  uncertain: 'Outcome uncertain',
  unknown: 'Unknown',
};

const STATE_TONES: Record<string, 'neutral' | 'info' | 'warning' | 'success' | 'danger'> = {
  waiting: 'neutral',
  dispatched: 'info',
  'device-acknowledged': 'info',
  printing: 'info',
  completed: 'success',
  failed: 'danger',
  uncertain: 'warning',
  unknown: 'neutral',
};

export function MerchantPrintQueueScreen({navigation, route}: Props) {
  const deviceId = route.params?.deviceId ?? '';
  const [jobs, setJobs] = useState<PrintJob[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await devicesApi.listDeviceJobs(services.api, deviceId);
      setJobs(result);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, [deviceId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen>
      <TopAppBar title="Print queue" subtitle={`Device ${deviceId}`} onBack={() => navigation.goBack()} />
      <Text variant="body" color="secondary" style={styles.intro}>
        Status as recorded by the server. Jobs are dispatched and executed by PrintEXE on the shop's PC — this list
        never claims a print happened unless the server recorded it.
      </Text>
      <FlatList
        data={jobs}
        keyExtractor={job => job.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={4} />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load print jobs.'} retryable onRetry={load} />
          ) : (
            <EmptyState icon="print" title="No print jobs" message="Jobs dispatched to this device will appear here." />
          )
        }
        renderItem={({item}) => (
          <Card style={styles.jobCard}>
            <View style={styles.jobRow}>
              <View style={styles.jobText}>
                <Text variant="body" numberOfLines={1}>
                  {item.documentName ?? 'Document'}
                </Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {item.orderReference ?? 'No order reference'}
                  {` · updated ${item.updatedAt || '—'}`}
                </Text>
              </View>
              <StatusBadge label={STATE_LABELS[item.state] ?? 'Unknown'} tone={STATE_TONES[item.state] ?? 'neutral'} />
            </View>
            {item.note ? (
              <Text variant="caption" color="secondary" style={styles.note}>
                {item.note}
              </Text>
            ) : null}
            {item.state === 'uncertain' ? (
              <Text variant="caption" color="muted" style={styles.note}>
                The device did not confirm the outcome. This is not marked as failed or completed — check the printer.
              </Text>
            ) : null}
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginBottom: 16,
  },
  list: {
    paddingVertical: 16,
  },
  skeletonWrap: {
    marginTop: 16,
  },
  jobCard: {
    marginBottom: 12,
  },
  jobRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  jobText: {
    flex: 1,
  },
  note: {
    marginTop: 8,
  },
});
