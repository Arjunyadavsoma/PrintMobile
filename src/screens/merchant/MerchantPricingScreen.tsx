/**
 * Merchant pricing management (C8): view and update the shop's pricing
 * table. Effective prices are validated server-side; the app shows the
 * table exactly as the backend returns it.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, TextInput, View} from 'react-native';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageLoading,
  Screen,
  Text,
  TopAppBar,
  useSnackbar,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {merchantApi, PricingTable} from '../../services/api/merchant';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantPricing'>;

export function MerchantPricingScreen({navigation}: Props) {
  const {show: showSnackbar} = useSnackbar();
  const [table, setTable] = useState<PricingTable | null>(null);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await merchantApi.getPricingTable(services.api);
      setTable(result);
      setEdits({});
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

  const save = async () => {
    if (!table) {
      return;
    }
    const updates = Object.entries(edits)
      .filter(([, price]) => price.trim() !== '')
      .map(([id, price]) => ({id, price: price.trim()}));
    if (updates.length === 0) {
      showSnackbar('No changes to save.', 'info');
      return;
    }
    setSaving(true);
    try {
      const services = getServices();
      const saved = await merchantApi.updatePricingEntries(services.api, updates);
      setTable(saved);
      setEdits({});
      showSnackbar('Pricing saved.', 'success');
    } catch (e) {
      showSnackbar(toAppError(e).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <TopAppBar title="Pricing" onBack={() => navigation.goBack()} />
      {phase === 'loading' ? <PageLoading /> : null}
      {phase === 'error' ? (
        <ErrorState message={error ?? 'Could not load pricing.'} retryable onRetry={load} />
      ) : null}
      {phase === 'ready' && table ? (
        <View style={styles.body}>
          <Text variant="body" color="secondary" style={styles.intro}>
            {table.entries.length} price{table.entries.length === 1 ? '' : 's'}
            {table.currency ? ` in ${table.currency}` : ''}. Changes are validated by the server.
          </Text>
          <FlatList
            data={table.entries}
            keyExtractor={entry => entry.id}
            ListEmptyComponent={
              <EmptyState icon="request-quote" title="No pricing configured" message="Add prices from the web dashboard until the mobile editor supports creating entries." />
            }
            ListFooterComponent={
              table.entries.length > 0 ? (
                <View>
                  <Button label="Save changes" onPress={save} loading={saving} disabled={Object.values(edits).every(value => value.trim() === '')} />
                  <Text variant="micro" color="muted" align="center" style={styles.note}>
                    Effective prices apply to new quotes immediately after the server accepts the change.
                  </Text>
                </View>
              ) : null
            }
            renderItem={({item}) => (
              <Card elevation="none" style={styles.entry}>
                <View style={styles.entryText}>
                  <Text variant="body">{item.label}</Text>
                  <Text variant="caption" color="muted">
                    {item.service}
                    {item.paperSize ? ` · ${item.paperSize.toUpperCase()}` : ''}
                    {item.colorMode ? ` · ${item.colorMode === 'bw' ? 'B&W' : 'color'}` : ''}
                    {item.sides ? ` · ${item.sides === 'double' ? 'double-sided' : 'single-sided'}` : ''} · per {item.unit}
                  </Text>
                </View>
                <View style={styles.entryPrice}>
                  <Text variant="body" color={edits[item.id] !== undefined ? 'muted' : 'primary'} style={styles.currentPrice}>
                    {item.price}
                  </Text>
                  <TextInput
                    value={edits[item.id] ?? ''}
                    onChangeText={text => setEdits(prev => ({...prev, [item.id]: text}))}
                    placeholder="new price"
                    keyboardType="decimal-pad"
                    accessibilityLabel={`New price for ${item.label}`}
                    style={styles.input}
                  />
                </View>
              </Card>
            )}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
  intro: {
    marginBottom: 12,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    padding: 12,
  },
  entryText: {
    flex: 1,
  },
  entryPrice: {
    width: 120,
    gap: 4,
  },
  currentPrice: {
    textAlign: 'right',
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 8,
    minHeight: 40,
    fontSize: 14,
  },
  note: {
    marginTop: 8,
    marginBottom: 16,
  },
});
