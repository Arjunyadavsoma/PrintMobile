/**
 * Checkout + payment — the REAL SaaS flow (Phase 14.5/14.7):
 * 1. `POST /api/v1/s/[slug]/orders` places the order (orderId + orderToken;
 *    server-verified idempotency; PRICES_CHANGED → re-quote).
 * 2. `POST /api/v1/orders/[id]/checkout` (X-Order-Token) returns the UPI
 *    intent deep link + amount (10-minute window).
 * 3. The customer pays in their UPI app, then submits the 12-digit UTR via
 *    `POST /api/v1/o/[token]/payment`. The shopkeeper confirms on the
 *    server — a client callback is NEVER treated as payment verification.
 */
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Linking, StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  Screen,
  StatusBadge,
  Text,
  TextInput,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {formatPaiseAsINR} from '../../services/api/saas/types';
import {ordersApi, Quote, PlaceOrderResult, CheckoutResult} from '../../services/api/saas/ordersApi';
import {getServices} from '../../services/registry';
import {rememberGuestOrder} from '../../services/storage/guestOrders';
import {useOrderDraftStore, allFilesReady} from '../../stores/orderDraft';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'Checkout'>;

type FlowPhase = 'review' | 'awaiting-utr' | 'submitted' | 'failed';

export function CheckoutScreen({navigation, route}: Props) {
  const theme = useTheme();
  const slug = route.params?.slug ?? '';
  const files = useOrderDraftStore(s => s.files);
  const orderId = useOrderDraftStore(s => s.orderId);
  const orderToken = useOrderDraftStore(s => s.orderToken);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quotePhase, setQuotePhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<PlaceOrderResult | null>(null);
  const [checkout, setCheckout] = useState<CheckoutResult | null>(null);
  const [flowPhase, setFlowPhase] = useState<FlowPhase>('review');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [utr, setUtr] = useState('');
  const [utrIssue, setUtrIssue] = useState<string | null>(null);

  const ready = useMemo(() => allFilesReady(files) && !!orderId && !!orderToken, [files, orderId, orderToken]);

  const refreshQuote = useCallback(async () => {
    setQuotePhase('loading');
    setQuoteError(null);
    try {
      const services = getServices();
      const result = await ordersApi.requestQuote(services.api, slug, {
        files: files.map(file => {
          const spec = file.spec;
          const pageCount = file.pageCount ?? 0;
          const colorPages = spec?.colorPages ?? [];
          const pageModes = Array.from({length: pageCount}, (_, index) => {
            const page = index + 1;
            const mode: 'color' | 'bw' | 'skip' = colorPages.includes(page) ? 'color' : 'bw';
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
      setQuotePhase('ready');
    } catch (e) {
      setQuoteError(toAppError(e).message);
      setQuotePhase('error');
    }
  }, [files, slug]);

  useEffect(() => {
    if (ready) {
      refreshQuote();
    }
  }, [ready, refreshQuote]);

  /** Step 1: place the order (idempotent on orderId + orderToken). */
  const place = useCallback(async () => {
    if (!orderId || !orderToken) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const services = getServices();
      const result = await ordersApi.placeOrder(services.api, slug, {
        orderId,
        orderToken,
        customerName: customerName.trim() === '' ? null : customerName.trim(),
        customerPhone: customerPhone.trim() === '' ? null : customerPhone.trim(),
        clientTotalPaise: quote?.totalPaise ?? null,
      });
      setPlaced(result);
      await rememberGuestOrder({
        token: result.token,
        orderNumber: result.orderNumber,
        shopName: null,
        placedAt: new Date().toISOString(),
      }).catch(() => undefined);
      return result;
    } catch (e) {
      const err = toAppError(e);
      setError(err.message);
      setFlowPhase('failed');
      if (err.code === 'PRICES_CHANGED') {
        // The server repriced — show the fresh quote before proceeding.
        await refreshQuote();
      }
      return null;
    } finally {
      setBusy(false);
    }
  }, [customerName, customerPhone, orderId, orderToken, quote, refreshQuote, slug]);

  /** Step 2: server-authorized checkout → UPI intent. */
  const startCheckout = useCallback(async () => {
    if (!orderId || !orderToken) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const services = getServices();
      const result = await ordersApi.checkout(services.api, orderId, orderToken);
      setCheckout(result);
      setFlowPhase('awaiting-utr');
    } catch (e) {
      setError(toAppError(e).message);
      setFlowPhase('failed');
    } finally {
      setBusy(false);
    }
  }, [orderId, orderToken]);

  const openUpiApp = () => {
    if (checkout?.upiUri) {
      Linking.openURL(checkout.upiUri).catch(() =>
        setError('Could not open your UPI app. Use the QR or the payee details in your UPI app manually.'),
      );
    }
  };

  /** Step 3: submit the UTR evidence — the shopkeeper confirms server-side. */
  const submitUtr = async () => {
    if (!placed) {
      return;
    }
    if (!/^\d{12}$/.test(utr.trim())) {
      setUtrIssue('Enter the 12-digit UTR / reference number from your UPI app.');
      return;
    }
    setUtrIssue(null);
    try {
      const services = getServices();
      await ordersApi.submitPayment(services.api, placed.token, {
        method: 'upi',
        utr: utr.trim(),
        declaredAmountPaise: checkout?.amountPaise ?? placed.totalPaise,
      });
      setFlowPhase('submitted');
    } catch (e) {
      setError(toAppError(e).message);
    }
  };

  const pay = async () => {
    const result = await place();
    if (result) {
      await startCheckout();
    }
  };

  if (!ready) {
    return (
      <Screen>
        <TopAppBar title="Checkout" onBack={() => navigation.goBack()} />
        <EmptyState
          icon="receipt-long"
          title="Nothing to check out"
          message="Add at least one verified document first."
          actionLabel="Back to upload"
          onAction={() => navigation.navigate('DocumentUpload', {slug})}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <TopAppBar title="Checkout" onBack={() => navigation.goBack()} />
      <Text variant="subheading" style={styles.sectionTitle}>
        Order summary
      </Text>
      {files.map(file => (
        <Card key={file.fileId} elevation="none" style={styles.docCard}>
          <Text variant="body" numberOfLines={1}>
            {file.fileName}
          </Text>
          <Text variant="caption" color="muted">
            {file.pageCount ?? '…'} pages · {file.spec?.copies ?? 1}× {file.spec?.paperSize?.toUpperCase() ?? 'A4'}
          </Text>
        </Card>
      ))}
      <Divider />
      {quotePhase === 'loading' ? (
        <Text variant="body" color="secondary" style={styles.sectionTitle}>
          Re-checking the price with the shop's server…
        </Text>
      ) : quotePhase === 'error' ? (
        <ErrorState message={quoteError ?? 'Could not confirm the price.'} retryable onRetry={refreshQuote} />
      ) : quote ? (
        <Card style={styles.totalCard}>
          <View style={styles.totalRow}>
            <Text variant="body">Subtotal</Text>
            <Text variant="body">{quote.subtotalPaise !== null ? formatPaiseAsINR(quote.subtotalPaise) : '—'}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text variant="subheading">Total (server-verified)</Text>
            <Text variant="title" style={{color: theme.palette.brand.primary}}>
              {quote.totalPaise !== null ? formatPaiseAsINR(quote.totalPaise) : '—'}
            </Text>
          </View>
        </Card>
      ) : null}

      {flowPhase === 'review' || flowPhase === 'failed' ? (
        <>
          <TextInput label="Your name (optional)" value={customerName} onChangeText={setCustomerName} placeholder="Arjun Yadav" />
          <TextInput label="Phone (optional)" value={customerPhone} onChangeText={setCustomerPhone} placeholder="9876543210" keyboardType="phone-pad" />
          {error ? (
            <Card elevation="none" style={[styles.errorCard, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
              <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
                {error}
              </Text>
              {error.includes('price') ? (
                <Text variant="caption" color="secondary">
                  The shop's prices changed — the summary above shows the new server total.
                </Text>
              ) : null}
            </Card>
          ) : null}
          <Button
            label={`Pay ${quote?.totalPaise != null ? formatPaiseAsINR(quote.totalPaise) : ''} via UPI`}
            onPress={pay}
            disabled={quotePhase !== 'ready'}
            loading={busy}
          />
          <Text variant="micro" color="muted" align="center" style={styles.footer}>
            Your order is placed once (idempotent), then your UPI app opens. Payment is confirmed by the shop's server —
            never by the app.
          </Text>
        </>
      ) : null}

      {flowPhase === 'awaiting-utr' && checkout && placed ? (
        <>
          <Card style={styles.upiCard}>
            <Text variant="subheading">Order {placed.orderNumber} placed</Text>
            <Text variant="caption" color="muted">
              Pickup code {placed.pickupCode} · Amount {formatPaiseAsINR(checkout.amountPaise)}
            </Text>
            <Button label="Open your UPI app" icon="account-balance-wallet" onPress={openUpiApp} style={styles.upiButton} />
            <Text variant="caption" color="secondary">
              After paying, enter the 12-digit UTR / reference number from your UPI app. The shop verifies it
              server-side before printing.
            </Text>
          </Card>
          <TextInput
            label="UTR / reference number"
            value={utr}
            onChangeText={text => {
              setUtr(text.replace(/\D/g, '').slice(0, 12));
              setUtrIssue(null);
            }}
            placeholder="123456789012"
            keyboardType="number-pad"
            error={utrIssue}
          />
          {error ? (
            <Card elevation="none" style={[styles.errorCard, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
              <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
                {error}
              </Text>
            </Card>
          ) : null}
          <Button label="Submit payment reference" onPress={submitUtr} disabled={utr.length !== 12} />
        </>
      ) : null}

      {flowPhase === 'submitted' && placed ? (
        <Card style={styles.submittedCard}>
          <StatusBadge label="Payment submitted" tone="warning" />
          <Text variant="heading" style={styles.submittedTitle}>
            Order {placed.orderNumber} — pickup code {placed.pickupCode}
          </Text>
          <Text variant="body" color="secondary">
            The shop is verifying your payment server-side. Once confirmed, your order moves to printing. Keep your
            pickup code — it identifies your printout.
          </Text>
          <Button
            label="Track this order"
            variant="secondary"
            onPress={() => navigation.navigate('OrderDetails', {orderToken: placed.token})}
            style={styles.submittedButton}
          />
          <Button
            label="Done"
            variant="ghost"
            onPress={() => {
              navigation.popToTop();
              navigation.navigate('ConsumerTabs', {screen: 'Home'});
            }}
          />
        </Card>
      ) : null}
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
  totalCard: {
    marginTop: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  errorCard: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  footer: {
    marginTop: 12,
    marginBottom: 8,
  },
  upiCard: {
    marginTop: 8,
  },
  upiButton: {
    marginVertical: 12,
  },
  submittedCard: {
    marginTop: 16,
  },
  submittedTitle: {
    marginTop: 12,
  },
  submittedButton: {
    marginTop: 16,
  },
});
