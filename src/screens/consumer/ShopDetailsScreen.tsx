/**
 * Shop details (B3): gallery, identity, contact and directions actions,
 * operating hours, services and pricing — all from the backend shop
 * record. The order CTA starts the document flow (Phase 5).
 */
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Dimensions, FlatList, Image, Linking, Share, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  PageLoading,
  Screen,
  StatusBadge,
  Text,
  useTheme,
} from '../../design-system';
import {AppError, toAppError} from '../../core/errors';
import {directionsUrl, formatDistanceKm, haversineKm} from '../../core/geo';
import {getServices} from '../../services/registry';
import {useLocationStore} from '../../services/location/locationStore';
import type {Shop} from '../../services/api/shops';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'ShopDetails'>;

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function ShopDetailsScreen({navigation, route}: Props) {
  const theme = useTheme();
  const shopId = route.params?.shopId ?? '';
  const [shop, setShop] = useState<Shop | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<AppError | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const coords = useLocationStore(s => s.coords);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await services.shops.getShop(shopId);
      setShop(result);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e));
      setPhase('error');
    }
  }, [shopId]);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const distanceKm = useMemo(() => {
    if (!coords || !shop?.location) {
      return null;
    }
    return haversineKm(coords, {latitude: shop.location.latitude, longitude: shop.location.longitude});
  }, [coords, shop]);

  const openDirections = () => {
    if (shop?.location) {
      Linking.openURL(directionsUrl(shop.location)).catch(() => undefined);
    }
  };

  const callShop = () => {
    if (shop?.phone) {
      Linking.openURL(`tel:${shop.phone}`).catch(() => undefined);
    }
  };

  const shareShop = () => {
    if (shop) {
      Share.share({message: `Print your documents at ${shop.name} — found on Printelyx.`}).catch(() => undefined);
    }
  };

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

  if (phase === 'error' || !shop) {
    return (
      <Screen scroll={false}>
        <View style={styles.topBar}>
          <IconButton icon="arrow-back" label="Go back" onPress={() => navigation.goBack()} />
        </View>
        <ErrorState message={error?.message ?? 'This shop could not be loaded.'} retryable onRetry={load} />
      </Screen>
    );
  }

  const covers = (shop.coverImages ?? (shop.imageUrl ? [shop.imageUrl] : []));

  return (
    <Screen refresh refreshing={refreshing} onRefresh={refresh} padded={false}>
      <View style={styles.topBar}>
        <IconButton icon="arrow-back" label="Go back" onPress={() => navigation.goBack()} />
        <View style={styles.topBarActions}>
          <IconButton icon="share" label="Share this shop" onPress={shareShop} />
        </View>
      </View>
      <View style={styles.inner}>
        <FlatList
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          data={covers.length > 0 ? covers : [null]}
          keyExtractor={(item, index) => (item ?? `cover-${index}`)}
          renderItem={({item}) =>
            item ? (
              <Image
                source={{uri: item}}
                style={styles.cover}
                accessibilityLabel={`${shop.name} photo`}
              />
            ) : (
              <View style={[styles.cover, styles.coverFallback, {backgroundColor: theme.palette.brandSoft}]}>
                <MaterialIcons name="print" size={48} color={theme.palette.brand.primary} />
              </View>
            )
          }
          style={styles.carousel}
        />
        <Text variant="title" style={styles.name}>
          {shop.name}
        </Text>
        <View style={styles.metaRow}>
          {shop.verified ? (
            <View style={styles.verified}>
              <MaterialIcons name="verified" size={16} color={theme.palette.brand.primary} />
              <Text variant="caption" style={{color: theme.palette.brand.primary}}>
                Verified
              </Text>
            </View>
          ) : null}
          {shop.rating != null ? (
            <View style={styles.rating}>
              <MaterialIcons name="star" size={15} color={theme.palette.semantic.warning} />
              <Text variant="caption">{shop.rating.toFixed(1)}</Text>
            </View>
          ) : null}
          {shop.openNow != null ? (
            <StatusBadge label={shop.openNow ? 'Open now' : 'Closed'} tone={shop.openNow ? 'success' : 'neutral'} />
          ) : null}
        </View>
        <Card elevation="none" style={styles.infoCard}>
          <View style={styles.infoRow}>
            <MaterialIcons name="place" size={20} color={theme.palette.inkSecondary} />
            <View style={styles.infoText}>
              <Text variant="body">{shop.address}</Text>
              {distanceKm !== null ? (
                <Text variant="caption" color="muted">
                  {formatDistanceKm(distanceKm)} away
                </Text>
              ) : null}
            </View>
          </View>
          {shop.phone ? (
            <>
              <Divider />
              <View style={styles.infoRow}>
                <MaterialIcons name="call" size={20} color={theme.palette.inkSecondary} />
                <Text variant="body" style={styles.infoText}>
                  {shop.phone}
                </Text>
              </View>
            </>
          ) : null}
          {shop.operatingHours && shop.operatingHours.length > 0 ? (
            <>
              <Divider />
              <View style={styles.infoRow}>
                <MaterialIcons name="schedule" size={20} color={theme.palette.inkSecondary} />
                <View style={styles.hoursWrap}>
                  {shop.operatingHours
                    .slice()
                    .sort((a, b) => a.day - b.day)
                    .map(entry => (
                      <View key={entry.day} style={styles.hoursRow}>
                        <Text variant="caption" color="secondary">
                          {DAY_NAMES[entry.day] ?? `Day ${entry.day}`}
                        </Text>
                        <Text variant="caption" color="muted">
                          {entry.opens} – {entry.closes}
                        </Text>
                      </View>
                    ))}
                </View>
              </View>
            </>
          ) : null}
        </Card>
        <View style={styles.actionsRow}>
          <Button label="Directions" variant="secondary" icon="directions" onPress={openDirections} disabled={!shop.location} style={styles.actionButton} />
          <Button label="Call" variant="secondary" icon="call" onPress={callShop} disabled={!shop.phone} style={styles.actionButton} />
        </View>
        <Text variant="heading" style={styles.sectionTitle}>
          Services & pricing
        </Text>
        {shop.services.length > 0 ? (
          <Card elevation="none" style={styles.servicesCard}>
            {shop.services.map((service, index) => (
              <View key={service.id}>
                {index > 0 ? <Divider /> : null}
                <View style={styles.serviceRow}>
                  <View style={styles.serviceText}>
                    <Text variant="body">{service.name}</Text>
                    {service.supportsColor ? (
                      <Text variant="caption" color="muted">
                        Color supported
                      </Text>
                    ) : null}
                  </View>
                  <Text variant="subheading">{service.basePrice ?? ''}</Text>
                </View>
              </View>
            ))}
          </Card>
        ) : (
          <EmptyState icon="print" title="No published services" message="This shop has not published services yet." />
        )}
        <Button label="Start an order" onPress={() => navigation.navigate('DocumentUpload', {shopId: shop.id})} style={styles.cta} />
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
  topBarActions: {
    flexDirection: 'row',
  },
  inner: {
    padding: 16,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  carousel: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  cover: {
    width: Dimensions.get('window').width - 32,
    height: 200,
  },
  coverFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    marginTop: 16,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  verified: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoCard: {
    marginTop: 16,
    gap: 4,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  infoText: {
    flex: 1,
  },
  hoursWrap: {
    flex: 1,
    gap: 4,
  },
  hoursRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
  },
  sectionTitle: {
    marginTop: 24,
    marginBottom: 12,
  },
  servicesCard: {
    paddingVertical: 4,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  serviceText: {
    flex: 1,
  },
  cta: {
    marginTop: 24,
  },
});
