/**
 * Checkout (B8): fresh server quote, terms acceptance, hosted payment
 * (order creation is idempotent; payment success is confirmed ONLY by
 * server verification). Duplicate submissions are structurally prevented.
 */
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {
  BlockingProgress,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  Screen,
  SelectionChip,
  Text,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {classifyPages, describePrintConfiguration} from '../../core/printConfig';
import {pricingApi, Quote} from '../../services/api/pricing';
import {getServices} from '../../services/registry';
import {useOrderDraftStore, allDocumentsReady} from '../../stores/orderDraft';
import {useCheckoutStore} from '../../stores/checkoutApp';
import type {PaymentMethod} from '../../services/api/payments';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'Checkout'>;

const PAYMENT_METHODS: {value: PaymentMethod; label: string}[] = [
  {value: 'upi', label: 'UPI'},
  {value: 'card', label: 'Card'},
  {value: 'netbanking', label: 'Net banking'},
];

export function CheckoutScreen({navigation, route}: Props) {
  const theme = useTheme();
  const shopId = route.params?.slug ?? '';
  const documents = useOrderDraftStore(s => s.documents);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quotePhase, setQuotePhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('upi');
  const phase = useCheckoutStore(s => s.phase);
  const error = useCheckoutStore(s => s.error);
  const order = useCheckoutStore(s => s.order);
  const start = useCheckoutStore(s => s.start);
  const retryPayment = useCheckoutStore(s => s.retryPayment);
  const checkAgain = useCheckoutStore(s => s.checkAgain);

  const items = useMemo(
    () =>
      documents.map(entry => ({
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
    [documents],
  );

  const refreshQuote = useCallback(async () => {
    setQuotePhase('loading');
    setQuoteError(null);
    try {
      const services = getServices();
      const result = await pricingApi.requestQuote(services.api, {shopId, items});
      setQuote(result);
      setQuotePhase('ready');
    } catch (e) {
      setQuoteError(toAppError(e).message);
      setQuotePhase('error');
    }
  }, [items, shopId]);

  useEffect(() => {
    refreshQuote();
  }, [refreshQuote]);

  // Navigate to confirmation once the server confirms payment.
  useEffect(() => {
    if (phase === 'succeeded' && order) {
      navigation.replace('OrderConfirmation', {orderId: order.id});
    }
  }, [navigation, order, phase]);

  const busy = phase === 'creating-order' || phase === 'initiating-payment' || phase === 'awaiting-approval' || phase === 'verifying';
  const canPay = quotePhase === 'ready' && acceptedTerms && !busy && allDocumentsReady(documents);

  const phaseText = () => {
    switch (phase) {
      case 'creating-order':
        return 'Creating your order (idempotent — no duplicate orders)';
      case 'initiating-payment':
        return 'Starting secure payment…';
      case 'awaiting-approval':
        return 'Waiting for the payment page to open…';
      case 'verifying':
        return 'Verifying the payment with the server…';
      default:
        return '';
    }
  };

  return (
    <Screen>
      <TopAppBar title="Checkout" onBack={() => navigation.goBack()} />
      {documents.length === 0 ? (
        <EmptyState
          icon="receipt-long"
          title="Nothing to check out"
          message="Add at least one document first."
          actionLabel="Back to upload"
          onAction={() => navigation.navigate('DocumentUpload', {slug: shopId})}
        />
      ) : (
        <View>
          <Text variant="subheading" style={styles.sectionTitle}>
            Order summary
          </Text>
          {documents.map(entry => {
            const classification = classifyPages(entry.configuration, entry.document.pageCount ?? 0);
            return (
              <Card key={entry.document.id} elevation="none" style={styles.docCard}>
                <Text variant="body" numberOfLines={1}>
                  {entry.document.fileName}
                </Text>
                <Text variant="caption" color="muted">
                  {describePrintConfiguration(entry.configuration)} · {classification.totalPages} pages
                </Text>
              </Card>
            );
          })}
          <Divider />
          <Text variant="subheading" style={styles.sectionTitle}>
            Price (re-confirmed by the server)
          </Text>
          {quotePhase === 'loading' ? (
            <View style={styles.quoteLoading}>
              <BlockingProgress label="Re-checking the price with the shop's server…" />
            </View>
          ) : quotePhase === 'error' ? (
            <ErrorState message={quoteError ?? 'Could not confirm the price.'} retryable onRetry={refreshQuote} />
          ) : quote ? (
            <Card>
              {quote.lines.map((line, index) => (
                <View key={`${line.label}-${index}`} style={styles.lineRow}>
                  <Text variant="body" style={styles.lineLabel}>
                    {line.label}
                  </Text>
                  <Text variant="body">{line.amount}</Text>
                </View>
              ))}
              <Divider />
              <View style={styles.totalRow}>
                <Text variant="subheading">Total ({quote.currency || 'amount'})</Text>
                <Text variant="title" style={{color: theme.palette.brand.primary}}>
                  {quote.total}
                </Text>
              </View>
            </Card>
          ) : null}

          <Text variant="subheading" style={styles.sectionTitle}>
            Payment method
          </Text>
          <Text variant="caption" color="muted" style={styles.methodNote}>
            Payment completes on the provider's secure page (browser / UPI app). Card details never enter Printelyx.
          </Text>
          <View style={styles.methodRow}>
            {PAYMENT_METHODS.map(option => (
              <SelectionChip
                key={option.value}
                label={option.label}
                value={option.value}
                selected={method === option.value}
                onSelect={setMethod}
              />
            ))}
          </View>

          <Pressable
            onPress={() => setAcceptedTerms(prev => !prev)}
            accessibilityRole="checkbox"
            accessibilityLabel="Accept the terms of service"
            accessibilityState={{checked: acceptedTerms}}
            style={styles.termsRow}>
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: acceptedTerms ? theme.palette.brand.primary : theme.palette.borderStrong,
                  backgroundColor: acceptedTerms ? theme.palette.brand.primary : 'transparent',
                },
              ]}>
              {acceptedTerms ? <Text variant="caption" color="onBrand">✓</Text> : null}
            </View>
            <Text variant="caption" color="secondary" style={styles.termsText}>
              I accept the print shop's terms and understand the final billable count is verified by the shop.
            </Text>
          </Pressable>

          {busy ? (
            <Card style={styles.phaseCard}>
              <BlockingProgress label={phaseText()} />
            </Card>
          ) : null}
          {phase === 'failed' && error ? (
            <Card elevation="none" style={[styles.errorCard, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
              <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
                {error.message}
              </Text>
              {order ? (
                <Button
                  label="Retry payment"
                  variant="secondary"
                  onPress={() => retryPayment(method)}
                  style={styles.retryRow}
                />
              ) : null}
            </Card>
          ) : null}
          {phase === 'pending-verification' ? (
            <Card elevation="none" style={[styles.pendingCard, {backgroundColor: theme.palette.semantic.warningSoft}]}>
              <Text variant="caption" style={{color: theme.palette.semantic.warning}}>
                The payment is still being confirmed by the server. Nothing was charged twice — check again in a moment.
              </Text>
              <Button label="Check payment status" variant="secondary" onPress={() => checkAgain()} style={styles.retryRow} />
            </Card>
          ) : null}

          <Button
            label="Pay now"
            onPress={() => start({shopId, quoteId: quote?.id ?? null, items}, method)}
            disabled={!canPay}
            loading={busy}
          />
          <Text variant="micro" color="muted" align="center" style={styles.footer}>
            Orders are created once (idempotent). Success is shown only after the server verifies the payment.
          </Text>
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
  quoteLoading: {
    minHeight: 140,
  },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  lineLabel: {
    flex: 1,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  methodNote: {
    marginBottom: 8,
  },
  methodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 16,
    minHeight: 44,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1.5,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  termsText: {
    flex: 1,
  },
  phaseCard: {
    marginTop: 16,
  },
  errorCard: {
    marginTop: 16,
  },
  pendingCard: {
    marginTop: 16,
  },
  retryRow: {
    marginTop: 12,
  },
  footer: {
    marginTop: 12,
    marginBottom: 8,
  },
});
