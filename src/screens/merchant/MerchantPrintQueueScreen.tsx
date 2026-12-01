/**
 * Print queue (real contract, Phase 14.10): `GET /api/v1/shops/me/jobs?status=`
 * with all twelve real statuses, and `POST /jobs/[jobId]/resolve` for
 * `needs_review`/`uncertain` outcomes — exactly-once semantics stay with
 * the server (attempts, leases, 24 h status idempotency).
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {
  BottomSheet,
  Button,
  Card,
  EmptyState,
  ErrorState,
  ListSkeleton,
  Screen,
  StatusBadge,
  Text,
  TopAppBar,
  useSnackbar,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {PrintJobStatus} from '../../services/api/saas/types';
import {merchantApi, MerchantJob} from '../../services/api/saas/merchantApi';
import {getServices} from '../../services/registry';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantPrintQueue'>;

const STATUS_FILTERS: PrintJobStatus[] = [
  'queued',
  'dispatched',
  'printing',
  'printed',
  'completed',
  'needs_review',
  'uncertain',
  'failed',
];

const STATUS_LABELS: Record<string, string> = {
  queued: 'Queued',
  assigned: 'Assigned',
  dispatched: 'Dispatched',
  received: 'Received',
  printing: 'Printing',
  spooled: 'Spooled',
  printed: 'Printed',
  completed: 'Completed',
  uncertain: 'Outcome uncertain',
  failed: 'Failed',
  cancelled: 'Cancelled',
  needs_review: 'Needs review',
};

export function MerchantPrintQueueScreen({navigation, route}: Props) {
  const deviceId = route.params?.deviceId ?? '';
  const {show: showSnackbar} = useSnackbar();
  const [status, setStatus] = useState<PrintJobStatus>('queued');
  const [jobs, setJobs] = useState<MerchantJob[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [resolveFor, setResolveFor] = useState<MerchantJob | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await merchantApi.listJobs(services.api, status);
      setJobs(deviceId === '' ? result.jobs : result.jobs.filter(job => job.deviceId === deviceId));
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, [deviceId, status]);

  useEffect(() => {
    load();
  }, [load]);

  const resolve = async (outcome: 'completed' | 'failed') => {
    if (!resolveFor) {
      return;
    }
    try {
      const services = getServices();
      await merchantApi.resolveJob(services.api, resolveFor.jobId, {outcome});
      showSnackbar(outcome === 'completed' ? 'Job resolved as printed.' : 'Job resolved as failed.', 'success');
      setResolveFor(null);
      await load();
    } catch (e) {
      setResolveFor(null);
      showSnackbar(toAppError(e).message, 'error');
    }
  };

  return (
    <Screen>
      <TopAppBar title="Print queue" subtitle={`Device ${deviceId.slice(0, 8)}`} onBack={() => navigation.goBack()} />
      <Text variant="body" color="secondary" style={styles.intro}>
        Jobs dispatched by the server and executed by PrintEXE. Uncertain and needs-review outcomes are resolved here —
        they are never auto-retried.
      </Text>
      <View style={styles.filterWrap}>
        {STATUS_FILTERS.map(value => (
          <Button
            key={value}
            label={STATUS_LABELS[value] ?? value}
            variant={status === value ? 'primary' : 'secondary'}
            onPress={() => setStatus(value)}
            block={false}
            style={styles.filterButton}
          />
        ))}
      </View>
      <FlatList
        data={jobs}
        keyExtractor={job => job.jobId}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={4} />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load print jobs.'} retryable onRetry={load} />
          ) : (
            <EmptyState icon="print" title="No jobs in this state" message="Jobs dispatched to devices appear here." />
          )
        }
        renderItem={({item}) => (
          <Card style={styles.jobCard}>
            <View style={styles.jobRow}>
              <View style={styles.jobText}>
                <Text variant="body" numberOfLines={1}>
                  {item.fileName ?? `Job ${item.jobId.slice(0, 8)}`}
                </Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {item.deviceName ?? 'Unassigned device'} · attempts {item.attempts}
                  {item.lastError ? ` · ${item.lastError}` : ''}
                </Text>
              </View>
              <StatusBadge
                label={STATUS_LABELS[item.status] ?? item.status}
                tone={item.status === 'completed' || item.status === 'printed' ? 'success' : item.status === 'failed' ? 'danger' : item.status === 'uncertain' || item.status === 'needs_review' ? 'warning' : 'info'}
              />
            </View>
            {(item.status === 'uncertain' || item.status === 'needs_review') ? (
              <Button label="Resolve outcome" variant="secondary" onPress={() => setResolveFor(item)} style={styles.resolveButton} />
            ) : null}
          </Card>
        )}
      />
      <BottomSheet visible={resolveFor !== null} title="Resolve this job?" onClose={() => setResolveFor(null)}>
        <Text variant="caption" color="secondary" style={styles.resolveIntro}>
          {resolveFor?.status === 'uncertain'
            ? 'The device did not confirm the outcome. Check the physical printer before resolving.'
            : 'PrintEXE flagged this job for review.'}
        </Text>
        <View style={styles.resolveActions}>
          <Button label="Not printed (failed)" variant="destructive" onPress={() => resolve('failed')} style={{flex: 1}} />
          <Button label="Printed (completed)" onPress={() => resolve('completed')} style={{flex: 1}} />
        </View>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginBottom: 12,
  },
  filterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  filterButton: {
    minHeight: 40,
  },
  list: {
    paddingBottom: 32,
  },
  skeletonWrap: {
    marginTop: 8,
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
  resolveButton: {
    marginTop: 12,
  },
  resolveIntro: {
    marginBottom: 16,
  },
  resolveActions: {
    flexDirection: 'row',
    gap: 12,
  },
});
