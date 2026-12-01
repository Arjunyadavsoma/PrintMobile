/**
 * User administration (D3): user list with search and role filter
 * (read-only monitoring; account actions remain with the web console).
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  ListSkeleton,
  Screen,
  SearchField,
  StatusBadge,
  Text,
  TopAppBar,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {adminApi, AdminUser} from '../../services/api/admin';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AdminStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminUsers'>;

const ROLE_FILTERS = ['all', 'consumer', 'merchant', 'admin'] as const;

export function AdminUsersScreen({navigation}: Props) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<(typeof ROLE_FILTERS)[number]>('all');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await adminApi.listUsers(services.api, {
        search: search.trim() === '' ? undefined : search.trim(),
        role: roleFilter === 'all' ? undefined : roleFilter,
      });
      setUsers(result);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, [roleFilter, search]);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <Screen scroll={false}>
      <TopAppBar title="Users" onBack={() => navigation.goBack()} />
      <SearchField value={search} onChangeText={setSearch} placeholder="Search users" accessibilityLabel="Search users" />
      <View style={styles.filters}>
        {ROLE_FILTERS.map(role => (
          <Button
            key={role}
            label={role === 'all' ? 'All roles' : role}
            variant={roleFilter === role ? 'primary' : 'secondary'}
            onPress={() => setRoleFilter(role)}
            block={false}
            style={styles.filterButton}
          />
        ))}
      </View>
      <FlatList
        data={users}
        keyExtractor={user => user.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={5} />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load users.'} retryable onRetry={load} />
          ) : (
            <EmptyState icon="people" title="No users match" message="Adjust the search or role filter." />
          )
        }
        renderItem={({item}) => (
          <Card elevation="none" style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text variant="body" numberOfLines={1}>
                  {item.name || 'Unnamed'}
                </Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {item.email}
                </Text>
              </View>
              <StatusBadge
                label={item.role === 'unknown' ? 'Unknown role' : item.role}
                tone={item.role === 'admin' ? 'danger' : item.role === 'merchant' ? 'info' : 'neutral'}
              />
              <StatusBadge
                label={item.accountStatus === 'unknown' ? 'Status unknown' : item.accountStatus}
                tone={item.accountStatus === 'suspended' ? 'danger' : 'success'}
              />
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 12,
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
