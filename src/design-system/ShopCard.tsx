/**
 * Shop card for discovery surfaces. Presentation types are local; Phase 4
 * API models satisfy them structurally. No field is fabricated — screens
 * only pass what the backend actually returned (unknown rating/distance
 * simply render nothing).
 */
import React from 'react';
import {Image, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Card} from './Card';
import {Text} from './Text';
import {useTheme} from './theme';

export interface ShopCardData {
  id: string;
  name: string;
  imageUrl?: string | null;
  /** Only shown when the backend vouches for it. */
  verified?: boolean;
  rating?: number | null;
  /** Only shown with location permission granted. */
  distanceKm?: number | null;
  startingPrice?: string | null;
  services: string[];
  openNow?: boolean | null;
}

export function ShopCard({shop, onPress, accessibilityLabel}: {shop: ShopCardData; onPress: () => void; accessibilityLabel?: string}) {
  const theme = useTheme();
  const cover = shop.imageUrl ? (
    <Image source={{uri: shop.imageUrl}} style={styles.image} accessibilityLabel={`${shop.name} photo`} />
  ) : (
    <View style={[styles.image, styles.imageFallback, {backgroundColor: theme.palette.brandSoft}]}>
      <MaterialIcons name="print" size={32} color={theme.palette.brand.primary} />
    </View>
  );
  return (
    <Card onPress={onPress} accessibilityLabel={accessibilityLabel ?? `Open ${shop.name}`} style={styles.card}>
      {cover}
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <View style={styles.titleRow}>
            <Text variant="subheading" numberOfLines={1}>
              {shop.name}
            </Text>
            {shop.verified ? (
              <MaterialIcons name="verified" size={16} color={theme.palette.brand.primary} />
            ) : null}
          </View>
          <View style={styles.metaRow}>
            {shop.rating != null ? (
              <View style={styles.rating}>
                <MaterialIcons name="star" size={13} color="#C77700" />
                <Text variant="caption">{shop.rating.toFixed(1)}</Text>
              </View>
            ) : null}
            {shop.distanceKm != null ? (
              <Text variant="caption" color="muted">
                {formatDistance(shop.distanceKm)}
              </Text>
            ) : null}
            {shop.startingPrice ? (
              <Text variant="caption" color="secondary">
                from {shop.startingPrice}
              </Text>
            ) : null}
          </View>
        </View>
        {shop.openNow != null ? (
          <View style={[styles.openBadge, {backgroundColor: shop.openNow ? theme.palette.semantic.successSoft : theme.palette.brandFaint}]}>
            <Text variant="micro" style={{color: shop.openNow ? theme.palette.semantic.success : theme.palette.inkSecondary}}>
              {shop.openNow ? 'Open' : 'Closed'}
            </Text>
          </View>
        ) : null}
      </View>
      {shop.services.length > 0 ? (
        <View style={styles.services}>
          {shop.services.slice(0, 3).map(service => (
            <View key={service} style={[styles.serviceChip, {backgroundColor: theme.palette.brandFaint}]}>
              <Text variant="micro" color="secondary">
                {service}
              </Text>
            </View>
          ))}
          {shop.services.length > 3 ? (
            <Text variant="micro" color="muted">
              +{shop.services.length - 3}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  if (km < 10) {
    return `${km.toFixed(1)} km`;
  }
  return `${Math.round(km)} km`;
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: 'hidden',
    marginBottom: 16,
  },
  image: {
    width: '100%',
    height: 120,
  },
  imageFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    paddingBottom: 8,
  },
  titleWrap: {
    flex: 1,
    marginRight: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  openBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  services: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  serviceChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
