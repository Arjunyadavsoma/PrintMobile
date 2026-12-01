/**
 * Price summary (B7): server-authoritative quote — every line, tax and
 * total comes from the backend pricing endpoint. The client recomputes
 * nothing and never trusts stale totals.
 */
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {
  BlockingProgress,
  Button,
  Card,
  Dialog,
  Divider,
  EmptyState,
  ErrorState,
  Screen,
  Text,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {AppError, toAppError} from '../../core/errors';
import {classifyPages, describePrintConfiguration} from '../../core/printConfig';
import {pricingApi, Quote} from '../../services/api/pricing';
import {getServices} from '../../services/registry';
import {isServicesRegistered} from '../../services/registry';
import {useOrderDraftStore, allDocumentsReady} from '../../stores/orderDraft';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'PriceSummary'>;

export function PriceSummaryScreen({navigation, route}: Props) {
  const theme = useTheme();
  const shopId = route.params?.shopId ?? '';
  const documents = useOrderDraftStore(s => s.documents);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<AppError | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [checkoutNoticeVisible, setCheckoutNoticeVisible] = useState(false);
  const ready = useMemo(() => allDocumentsReady(documents), [documents]);

  const requestQuote = useCallback(async () => {
    setRequesting(true);
    setPhase('loading');
    setError(null);
    try {
      const services = getServices();
      const result = await pricingApi.requestQuote(services.api, {
        shopId,
        items: documents.map(entry => ({
          documentId: entry.document.id,
          colorMode: entry.configuration.colorMode,
          colorRanges: entry.configuration.colorRanges,
          bwRanges: entry.configuration.bwRanges,
          paperSize: entry.configuration.paperSize,
          sides: entry.configuration.sides,
          copies: entry.configuration.copies,
          orientation: entry.configuration.orientation,
          pageRange: entry.configuration.pageRange,
          instructions: entry.configuration.instructions === '' ? undefined : entry.configuration.instructions,
        })),
      });
      setQuote(result);
      setPhase('ready');
    } catch (e) {
      setError(toAppError(e));
      setPhase('error');
    } finally {
      setRequesting(false);
    }
  }, [documents, shopId]);

  useEffect(() => {
    if (ready) {
      requestQuote();
    } else {
      setPhase('error');
      setError(new AppError('validation', 'All documents need a verified page count before pricing.'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  return (
    <Screen>
      <TopAppBar title="Price summary" onBack={() => navigation.goBack()} />
      {documents.length === 0 ? (
        <EmptyState
          icon="receipt-long"
          title="Nothing to price"
          message="Add at least one document with a verified page count first."
          actionLabel="Back to upload"
          onAction={() => navigation.navigate('DocumentUpload', {shopId})}
        />
      ) : (
        <View>
          <Text variant="subheading" style={styles.sectionTitle}>
            Your documents
          </Text>
          {documents.map(entry => {
            const classification = classifyPages(entry.configuration, entry.document.pageCount ?? 0);
            return (
              <Card key={entry.document.id} elevation="none" style={styles.docCard}>
                <Text variant="body" numberOfLines={1}>
                  {entry.document.fileName}
                </Text>
                <Text variant="caption" color="muted">
                  {describePrintConfiguration(entry.configuration)}
                </Text>
                <View style={styles.classificationRow}>
                  <Text variant="caption" color="secondary">
                    {classification.totalPages} pages total
                  </Text>
                  {entry.configuration.colorMode !== 'bw' ? (
                    <Text variant="caption" color="secondary">
                      · {classification.colorPages} in color
                    </Text>
                  ) : null}
                  {entry.configuration.instructions !== '' ? (
                    <Text variant="caption" color="muted" numberOfLines={1}>
                      · “{entry.configuration.instructions}”
                    </Text>
                  ) : null}
                </View>
              </Card>
            );
          })}
          <Divider />
          <Text variant="subheading" style={styles.sectionTitle}>
            Quote from the shop's server
          </Text>
          {phase === 'loading' && !quote ? (
            <View style={styles.loadingWrap}>
              <BlockingProgress label="Calculating the exact price with the shop's server…" />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error?.message ?? 'Could not get a quote.'} retryable onRetry={requestQuote} />
          ) : quote ? (
            <Card>
              {quote.lines.map((line, index) => (
                <View key={`${line.label}-${index}`} style={styles.lineRow}>
                  <View style={styles.lineText}>
                    <Text variant="body">{line.label}</Text>
                    {line.detail ? (
                      <Text variant="caption" color="muted">
                        {line.detail}
                      </Text>
                    ) : null}
                  </View>
                  <Text variant="body" weight="600">
                    {line.amount}
                  </Text>
                </View>
              ))}
              {quote.taxes.length > 0 ? <Divider /> : null}
              {quote.taxes.map((tax, index) => (
                <View key={`tax-${tax.label}-${index}`} style={styles.lineRow}>
                  <Text variant="caption" color="secondary">
                    {tax.label}
                  </Text>
                  <Text variant="caption" color="secondary">
                    {tax.amount}
                  </Text>
                </View>
              ))}
              <Divider />
              <View style={styles.totalRow}>
                <Text variant="subheading">Total ({quote.currency || 'amount'})</Text>
                <Text variant="title" style={{color: theme.palette.brand.primary}}>
                  {quote.total}
                </Text>
              </View>
              <Text variant="micro" color="muted" style={styles.authorityNote}>
                Prices are calculated and verified by the shop's server. The final amount is confirmed again at checkout.
              </Text>
            </Card>
          ) : null}
          <View style={styles.actions}>
            <Button label="Recalculate" variant="secondary" icon="refresh" onPress={requestQuote} loading={requesting} disabled={!ready} />
            <Button
              label="Continue to checkout"
              onPress={() => {
                // Checkout and payment wiring is the next phase (B8). Until
                // then this action states exactly where the flow stands.
                setCheckoutNoticeVisible(true);
              }}
              disabled={phase !== 'ready' || !quote}
            />
          </View>
          {!isServicesRegistered() ? (
            <Text variant="caption" color="muted" style={styles.note}>
              No server connected — quotes need a configured Printelyx API (set it from the sign-in screen).
            </Text>
          ) : null}
        </View>
      )}
      <Dialog
        visible={checkoutNoticeVisible}
        title="Checkout comes next"
        message="Checkout and payment (card handling, verification and order creation) is the next build step. Your draft and quote are kept on this screen meanwhile."
        onClose={() => setCheckoutNoticeVisible(false)}>
        <Button label="Got it" onPress={() => setCheckoutNoticeVisible(false)} />
      </Dialog>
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
  classificationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  loadingWrap: {
    minHeight: 160,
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
  authorityNote: {
    marginTop: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  note: {
    marginTop: 12,
  },
});
