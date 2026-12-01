/**
 * Shop details (real contract, Phase 14.4): slug-based. Display data comes
 * from the discovery card (nearby payload, passed via route params) plus
 * `GET /api/v1/shops/[slug]` (name, UPI, pricing config, privacy policy
 * numbers). Nothing is fabricated: fields the SaaS does not provide
 * (ratings, reviews) are not shown.
 */
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Linking, Share, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  PageLoading,
  Screen,
  StatusBadge,
  Text,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {directionsUrl} from '../../core/geo';
import {formatPaiseAsINR} from '../../services/api/saas/types';
import {getServices} from '../../services/registry';
import {shopsApi, ShopInfo, NearbyShop} from '../../services/api/saas/shopsApi';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'ShopDetails'>;

export function ShopDetailsScreen({navigation, route}: Props) {
  const theme = useTheme();
  const slug = route.params?.slug ?? '';
  const summary: NearbyShop | undefined = route.params?.summary;
  const [info, setInfo] = useState<ShopInfo | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await shopsApi.getShopInfo(services.api, slug);
      setInfo(result);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  const name = summary?.name ?? info?.name ?? slug;
  const openDirections = () => {
    if (summary?.latitude != null && summary?.longitude != null) {
      Linking.openURL(
        directionsUrl({latitude: summary.latitude, longitude: summary.longitude}),
      ).catch(() => undefined);
    }
  };

  const pricingRows = useMemo(() => {
    if (!summary) {
      return null;
    }
    return [
      {label: 'Black & white A4', value: summary.pricingSummary.bwA4PerPage},
      {label: 'Color A4', value: summary.pricingSummary.colorA4PerPage},
      {label: 'Minimum order', value: summary.pricingSummary.minOrderValue},
    ];
  }, [summary]);

  if (phase === 'loading') {
    return (
      <Screen scroll={false}>
        <View style={styles.topBar}>
          <IconButton icon="arrow-back" label="Go back" onPress={() => navigation.goBack()} />
        </View>
        <PageLoading />
      </Screen>
    );
  }

  if (phase === 'error') {
    return (
      <Screen scroll={false}>
        <View style={styles.topBar}>
          <IconButton icon="arrow-back" label="Go back" onPress={() => navigation.goBack()} />
        </View>
        <ErrorState message={error ?? 'This shop could not be loaded.'} retryable onRetry={load} />
      </Screen>
    );
  }

  return (
    <Screen refresh refreshing={false} onRefresh={load} padded={false}>
      <View style={styles.topBar}>
        <IconButton icon="arrow-back" label="Go back" onPress={() => navigation.goBack()} />
        <IconButton
          icon="directions"
          label="Open directions"
          onPress={openDirections}
        />
        <IconButton
          icon="share"
          label="Share this shop"
          onPress={() =>
            Share.share({message: `Print your documents at ${name} — found on Printelyx.`}).catch(() => undefined)
          }
        />
      </View>
      <View style={styles.inner}>
        <Text variant="title">{name}</Text>
        <View style={styles.metaRow}>
          {summary?.acceptingOrders != null ? (
            <StatusBadge
              label={summary.acceptingOrders ? 'Accepting orders' : 'Not accepting orders'}
              tone={summary.acceptingOrders ? 'success' : 'neutral'}
            />
          ) : null}
          {summary?.queueCount != null ? (
            <Text variant="caption" color="muted">
              {summary.queueCount} in queue
            </Text>
          ) : null}
          {summary?.waitMinutes != null ? <Text variant="caption" color="muted">· ~{summary.waitMinutes} min wait</Text> : null}
        </View>
        {summary?.address ? (
          <Card elevation="none" style={styles.infoCard}>
            <View style={styles.infoRow}>
              <MaterialIcons name="place" size={20} color={theme.palette.inkSecondary} />
              <View style={styles.infoText}>
                <Text variant="body">{summary.address}</Text>
                {summary.distanceLabel ?? (summary.distanceKm != null ? `${summary.distanceKm} km away` : null) ? (
                  <Text variant="caption" color="muted">
                    {summary.distanceLabel ?? `${summary.distanceKm} km away`}
                  </Text>
                ) : null}
              </View>
            </View>
          </Card>
        ) : null}
        {summary?.availableServices && summary.availableServices.length > 0 ? (
          <View style={styles.servicesRow}>
            {summary.availableServices.map(service => (
              <View key={service} style={[styles.serviceChip, {backgroundColor: theme.palette.brandFaint}]}>
                <Text variant="micro" color="secondary">
                  {service.replace(/_/g, ' ')}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
        {pricingRows ? (
          <Card elevation="none" style={styles.infoCard}>
            <Text variant="subheading">Pricing</Text>
            {pricingRows.map(row => (
              <View key={row.label} style={styles.priceRow}>
                <Text variant="body">{row.label}</Text>
                <Text variant="body" weight="600">
                  {formatPaiseAsINR(row.value)}
                  {row.label === 'Minimum order' ? '' : '/page'}
                </Text>
              </View>
            ))}
          </Card>
        ) : (
          <EmptyState icon="request-quote" title="Pricing not published" message="This shop has not published pricing yet." />
        )}
        {info?.privacy ? (
          <Card elevation="none" style={styles.infoCard}>
            <Text variant="subheading">File privacy</Text>
            <Text variant="caption" color="secondary">
              Download links expire after {info.privacy.downloadUrlsExpireSeconds / 60} minutes; uploaded files are
              auto-deleted {info.privacy.autoDeleteAfterCollectSeconds / 60} minutes after pickup.
            </Text>
          </Card>
        ) : null}
        <Button
          label="Start an order"
          onPress={() => navigation.navigate('DocumentUpload', {slug})}
          disabled={summary?.acceptingOrders === false}
          style={styles.cta}
        />
        {summary?.acceptingOrders === false ? (
          <Text variant="caption" color="muted" align="center" style={styles.closedNote}>
            This shop is not accepting orders right now.
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  inner: {
    padding: 16,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    paddingBottom: 32,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
    marginTop: 8,
  },
  infoCard: {
    marginTop: 16,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 4,
  },
  infoText: {
    flex: 1,
  },
  servicesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 16,
  },
  serviceChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  cta: {
    marginTop: 24,
  },
  closedNote: {
    marginTop: 8,
  },
});
