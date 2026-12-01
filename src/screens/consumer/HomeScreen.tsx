/**
 * Consumer home (real contract, Phase 14.4): greeting, location chip,
 * search entry and the nearby-shops feed from `GET /api/shops/nearby`.
 * Distance, open status, queue counts and pricing come from the server.
 */
import React, {useEffect, useMemo} from 'react';
import {Pressable, SectionList, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  EmptyState,
  ErrorState,
  Screen,
  ShopCard,
  ShopCardSkeleton,
  Text,
  useTheme,
} from '../../design-system';
import {formatPaiseAsINR} from '../../services/api/saas/types';
import {DEFAULT_FILTERS, toShopQueryInput, useDiscoveryStore} from '../../stores/discovery';
import {useLocationStore} from '../../services/location/locationStore';
import {useShopsFeed} from './useShopsFeed';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerTabParamList, ConsumerStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<ConsumerTabParamList, 'Home'>,
  NativeStackScreenProps<ConsumerStackParamList>
>;

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
}

export function HomeScreen({navigation}: Props) {
  const theme = useTheme();
  const locationStatus = useLocationStore(s => s.status);
  const coords = useLocationStore(s => s.coords);
  const requestLocation = useLocationStore(s => s.request);
  const setQuery = useDiscoveryStore(s => s.setQuery);
  const feed = useShopsFeed();

  const query = useMemo(
    () => toShopQueryInput({query: '', filters: DEFAULT_FILTERS}, coords),
    [coords],
  );

  useEffect(() => {
    feed.load(query);
  }, [feed, query]);

  const locationLabel = () => {
    if (locationStatus === 'granted') {
      return 'Near you';
    }
    if (locationStatus === 'requesting') {
      return 'Locating…';
    }
    return 'Everywhere';
  };

  return (
    <Screen scroll={false}>
      <View style={styles.headerRow}>
        <View>
          <Text variant="heading">{greeting()}</Text>
          <Pressable
            onPress={() => requestLocation()}
            accessibilityRole="button"
            accessibilityLabel={`Location: ${locationLabel()}. Tap to ${locationStatus === 'granted' ? 'refresh' : 'enable'} location.`}
            style={styles.locationChip}>
            <MaterialIcons
              name={locationStatus === 'granted' ? 'my-location' : 'location-on'}
              size={16}
              color={theme.palette.brand.primary}
            />
            <Text variant="caption" style={{color: theme.palette.brand.primary}}>
              {locationLabel()}
            </Text>
          </Pressable>
        </View>
        <Pressable
          onPress={() => navigation.navigate('ConsumerTabs', {screen: 'Profile'})}
          accessibilityRole="button"
          accessibilityLabel="Your profile">
          <View style={[styles.avatarFallback, {backgroundColor: theme.palette.brandSoft}]}>
            <MaterialIcons name="person" size={20} color={theme.palette.brand.primary} />
          </View>
        </Pressable>
      </View>
      <Pressable
        onPress={() => {
          setQuery('');
          navigation.navigate('ConsumerTabs', {screen: 'Discover'});
        }}
        accessibilityRole="search"
        accessibilityLabel="Search print shops"
        style={[styles.searchPress, {backgroundColor: theme.palette.surface, borderColor: theme.palette.border, borderRadius: theme.radii.md}]}>
        <MaterialIcons name="search" size={20} color={theme.palette.inkMuted} />
        <Text variant="body" color="muted" style={styles.searchText}>
          Search shops, services, places
        </Text>
      </Pressable>
      <SectionList
        sections={[{key: 'nearby', data: feed.phase === 'loading' ? [] : feed.items}]}
        keyExtractor={item => item.id}
        refreshing={feed.refreshing}
        onRefresh={feed.refresh}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <Text variant="subheading" style={styles.sectionTitle}>
            {locationStatus === 'granted' ? 'Shops near you' : 'Print shops'}
          </Text>
        }
        renderItem={({item}) => (
          <ShopCard
            shop={{
              id: item.slug,
              name: item.name,
              imageUrl: item.image,
              rating: item.rating,
              distanceKm: item.distanceKm,
              startingPrice: `${formatPaiseAsINR(item.pricingSummary.bwA4PerPage)}/page`,
              services: item.availableServices,
              openNow: item.acceptingOrders,
            }}
            onPress={() => navigation.navigate('ShopDetails', {slug: item.slug})}
          />
        )}
        ListEmptyComponent={
          feed.phase === 'loading' ? (
            <View>
              <ShopCardSkeleton />
              <ShopCardSkeleton />
            </View>
          ) : feed.phase === 'error' ? (
            <ErrorState message={feed.error?.message ?? 'Could not load shops.'} retryable onRetry={() => feed.load(query)} />
          ) : (
            <EmptyState
              icon="storefront"
              title="No shops found"
              message="No print shops matched this search on your server."
              actionLabel="Try again"
              onAction={() => feed.load(query)}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    marginTop: 8,
    marginBottom: 16,
  },
  avatarFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    right: 0,
    top: 0,
  },
  locationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
    minHeight: 32,
  },
  searchPress: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  searchText: {
    flex: 1,
  },
  sectionTitle: {
    marginTop: 24,
    marginBottom: 12,
  },
  listContent: {
    paddingBottom: 32,
  },
});
