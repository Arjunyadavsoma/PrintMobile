/**
 * Price summary — the REAL server-authoritative quote (Phase 14.5):
 * `POST /api/v1/s/[slug]/quote` (stateless, no quote id) with pageModes
 * built from the saved spec. Every amount is integer paise from the
 * server; the client computes nothing.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  Screen,
  Text,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {formatPaiseAsINR} from '../../services/api/saas/types';
import {ordersApi, Quote} from '../../services/api/saas/ordersApi';
import {getServices} from '../../services/registry';
import {useOrderDraftStore, allFilesReady} from '../../stores/orderDraft';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'PriceSummary'>;

export function PriceSummaryScreen({navigation, route}: Props) {
  const theme = useTheme();
  const slug = route.params?.slug ?? '';
  const files = useOrderDraftStore(s => s.files);
  const orderId = useOrderDraftStore(s => s.orderId);
  const orderToken = useOrderDraftStore(s => s.orderToken);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);

  const requestQuote = useCallback(async () => {
    setRequesting(true);
    setPhase('loading');
    setError(null);
    try {
      const services = getServices();
      const result = await ordersApi.requestQuote(services.api, slug, {
        files: files.map(file => {
          const spec = file.spec;
          const pageCount = file.pageCount ?? 0;
          const colorPages = spec?.colorPages ?? [];
          const skipPages = spec?.skipPages ?? [];
          const pageModes = Array.from({length: pageCount}, (_, index) => {
            const page = index + 1;
            const mode: 'color' | 'bw' | 'skip' = colorPages.includes(page) ? 'color' : skipPages.includes(page) ? 'skip' : 'bw';
            return {page, mode};
          });
          return {
            fileId: file.fileId,
            spec: {
              pageModes,
              copies: spec?.copies ?? 1,
              sides: spec?.sides ?? 'SINGLE',
              pagesPerSheet: spec?.pagesPerSheet ?? 1,
              paperSize: spec?.paperSize ?? 'a4',
              paperType: spec?.paperType ?? 'PLAIN',
              collate: spec?.collate ?? true,
            },
          };
        }),
      });
      setQuote(result);
      setPhase('ready');
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    } finally {
      setRequesting(false);
    }
  }, [files, slug]);

  useEffect(() => {
    if (allFilesReady(files) && orderId && orderToken) {
      requestQuote();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allFilesReady(files), orderId, orderToken]);

  return (
    <Screen>
      <TopAppBar title="Price summary" onBack={() => navigation.goBack()} />
      {files.length === 0 ? (
        <EmptyState
          icon="receipt-long"
          title="Nothing to price"
          message="Add at least one document with a verified page count first."
          actionLabel="Back to upload"
          onAction={() => navigation.navigate('DocumentUpload', {slug})}
        />
      ) : (
        <View>
          <Text variant="subheading" style={styles.sectionTitle}>
            Your documents
          </Text>
          {files.map(file => (
            <Card key={file.fileId} elevation="none" style={styles.docCard}>
              <Text variant="body" numberOfLines={1}>
                {file.fileName}
              </Text>
              <Text variant="caption" color="muted">
                {file.pageCount ?? '…'} pages · {file.spec?.copies ?? 1} cop
                {(file.spec?.copies ?? 1) === 1 ? 'y' : 'ies'} ·{' '}
                {(file.spec?.paperSize ?? 'a4').toUpperCase()} · {file.spec?.sides === 'DOUBLE' ? 'double-sided' : 'single-sided'}
                {file.spec?.colorPages?.length ? ` · ${file.spec.colorPages.length} color pages` : ' · all B&W'}
              </Text>
            </Card>
          ))}
          <Divider />
          <Text variant="subheading" style={styles.sectionTitle}>
            Quote from the shop's server
          </Text>
          {phase === 'error' ? (
            <ErrorState message={error ?? 'Could not get a quote.'} retryable onRetry={requestQuote} />
          ) : quote ? (
            <Card>
              {quote.lines.map((line, index) => (
                <View key={`${line.paperSize}-${line.colorMode}-${index}`} style={styles.lineRow}>
                  <View style={styles.lineText}>
                    <Text variant="body">
                      {line.pages} × {line.paperSize.toUpperCase()} {line.colorMode === 'COLOR' ? 'color' : 'B&W'} ·{' '}
                      {line.copies} cop{line.copies === 1 ? 'y' : 'ies'}
                    </Text>
                    {line.perPagePaise !== null ? (
                      <Text variant="caption" color="muted">
                        {formatPaiseAsINR(line.perPagePaise)}/page
                      </Text>
                    ) : null}
                  </View>
                  <Text variant="body" weight="600">
                    {line.linePaise !== null ? formatPaiseAsINR(line.linePaise) : '—'}
                  </Text>
                </View>
              ))}
              {quote.addonsDetail.length > 0 ? <Divider /> : null}
              {quote.addonsDetail.map(addon => (
                <View key={addon.label} style={styles.lineRow}>
                  <Text variant="caption" color="secondary">
                    {addon.label} × {addon.quantity}
                  </Text>
                  <Text variant="caption" color="secondary">
                    {formatPaiseAsINR(addon.linePaise)}
                  </Text>
                </View>
              ))}
              <Divider />
              <View style={styles.totalRow}>
                <Text variant="subheading">Subtotal</Text>
                <Text variant="body">{quote.subtotalPaise !== null ? formatPaiseAsINR(quote.subtotalPaise) : '—'}</Text>
              </View>
              <View style={styles.totalRow}>
                <Text variant="subheading">Total</Text>
                <Text variant="title" style={{color: theme.palette.brand.primary}}>
                  {quote.totalPaise !== null ? formatPaiseAsINR(quote.totalPaise) : '—'}
                </Text>
              </View>
              {quote.warnings.length > 0 ? (
                <View style={styles.warningCard}>
                  {quote.warnings.map(warning => (
                    <Text key={warning} variant="caption" style={{color: theme.palette.semantic.warning}}>
                      {warning}
                    </Text>
                  ))}
                </View>
              ) : null}
              <Text variant="micro" color="muted" style={styles.authorityNote}>
                Prices are calculated and verified by the shop's server. The final amount is re-confirmed at checkout.
              </Text>
            </Card>
          ) : (
            <Text variant="body" color="secondary">
              Calculating the exact price with the shop's server…
            </Text>
          )}
          <View style={styles.actions}>
            <Button label="Recalculate" variant="secondary" icon="refresh" onPress={requestQuote} loading={requesting} disabled={phase !== 'ready'} />
            <Button
              label="Continue to checkout"
              onPress={() => navigation.navigate('Checkout', {slug})}
              disabled={phase !== 'ready' || quote === null}
            />
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    marginTop: 16,
    marginBottom: 12,
  },
  docCard: {
    marginBottom: 8,
    padding: 12,
  },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 12,
  },
  lineText: {
    flex: 1,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  warningCard: {
    marginTop: 8,
  },
  authorityNote: {
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
});
