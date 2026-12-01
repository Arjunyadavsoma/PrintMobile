/**
 * Consumer home (B1): greeting, location chip, search entry and the real
 * nearby-shops feed. No categories or promotions are invented — sections
 * appear when the backend provides data for them.
 */
import React, {useEffect, useMemo} from 'react';
import {Pressable, SectionList, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  Avatar,
  EmptyState,
  ErrorState,
  Screen,
  ShopCard,
  ShopCardSkeleton,
  Text,
  useTheme,
} from '../../design-system';
import {haversineKm} from '../../core/geo';
import {DEFAULT_FILTERS, toShopQueryInput, useDiscoveryStore} from '../../stores/discovery';
import {useSessionStore} from '../../stores/session';
import {useLocationStore} from '../../services/location/locationStore';
import {Shop} from '../../services/api/shops';
import {useShopsFeed} from './useShopsFeed';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerTabParamList, ConsumerStackParamList, RootStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<ConsumerTabParamList, 'Home'>,
  NativeStackScreenProps<ConsumerStackParamList> & NativeStackScreenProps<RootStackParamList>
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
  const user = useSessionStore(s => s.session?.user ?? null);
  const locationStatus = useLocationStore(s => s.status);
  const coords = useLocationStore(s => s.coords);
  const requestLocation = useLocationStore(s => s.request);
  const setQuery = useDiscoveryStore(s => s.setQuery);
  const feed = useShopsFeed();

  const query = useMemo(() => toShopQueryInput({query: '', filters: DEFAULT_FILTERS}, coords), [coords]);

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

  const sections = useMemo(() => {
    const nearby = feed.phase === 'loading' ? [] : feed.items;
    return [{key: 'nearby', data: nearby}];
  }, [feed.items, feed.phase]);

  return (
    <Screen scroll={false}>
      <View style={styles.headerRow}>
        <View>
          <Text variant="heading">
            {greeting()}
            {user ? `, ${user.name.split(' ')[0]}` : ''}
          </Text>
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
          <Avatar name={user?.name ?? 'Your account'} size={40} />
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
        sections={sections}
        keyExtractor={item => item.id}
        refreshing={feed.refreshing}
        onRefresh={feed.refresh}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <Text variant="subheading" style={styles.sectionTitle}>
            {locationStatus === 'granted' ? 'Shops near you' : 'All shops'}
          </Text>
        }
        renderItem={({item}: {item: Shop}) => (
          <ShopCard
            shop={{
              id: item.id,
              name: item.name,
              imageUrl: item.imageUrl,
              verified: item.verified,
              rating: item.rating,
              openNow: item.openNow,
              services: item.services.map(service => service.name),
              distanceKm:
                coords && item.location
                  ? haversineKm(coords, {latitude: item.location.latitude, longitude: item.location.longitude})
                  : null,
              startingPrice: item.services.find(service => service.basePrice)?.basePrice ?? null,
            }}
            onPress={() => navigation.navigate('ShopDetails', {shopId: item.id})}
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
              title="No shops yet"
              message={coords ? 'No print shops match this area right now.' : 'No print shops are published for this server yet.'}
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
