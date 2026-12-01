/**
 * Admin audit log (real contract, Phase 14.11): the SaaS has NO admin
 * user-list endpoint. `GET /api/v1/admin/audit` is the real accountability
 * surface — this screen renders it (user/shop actions with timestamps).
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {Card, EmptyState, ErrorState, ListSkeleton, Screen, Text, TopAppBar} from '../../design-system';
import {toAppError} from '../../core/errors';
import {adminApi} from '../../services/api/saas/adminApi';
import {getServices} from '../../services/registry';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AdminStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminUsers'>;

export function AdminUsersScreen({navigation}: Props) {
  const [entries, setEntries] = useState<Array<{id: string; shopId: string | null; userId: string | null; action: string; entityType: string | null; entityId: string | null; createdAt: string}>>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      setEntries(await adminApi.listAudit(services.api, {limit: 100}));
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
      <TopAppBar title="Audit log" onBack={() => navigation.goBack()} />
      <Text variant="caption" color="muted" style={styles.intro}>
        Server-recorded accountability trail. (The platform has no admin user list; user activity surfaces here and
        via shop owners in the Shops screen.)
      </Text>
      <FlatList
        data={entries}
        keyExtractor={entry => entry.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}><ListSkeleton rows={5} /></View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load the audit log.'} retryable onRetry={load} />
          ) : (
            <EmptyState icon="history" title="No audit entries yet" message="Recorded actions will appear here." />
          )
        }
        renderItem={({item}) => (
          <Card elevation="none" style={styles.card}>
            <Text variant="body" numberOfLines={1}>{item.action}</Text>
            <Text variant="caption" color="muted" numberOfLines={2}>
              {item.entityType ?? 'entity'}
              {item.entityId ? ` ${item.entityId.slice(0, 8)}…` : ''} · user {item.userId?.slice(0, 8) ?? '—'} ·{' '}
              {item.createdAt}
            </Text>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {marginBottom: 12},
  list: {paddingBottom: 32},
  skeletonWrap: {marginTop: 8},
  card: {marginBottom: 8},
});
