/**
 * Shop discovery (B2): search, filters, sorting and paginated results.
 * Location is optional — denial degrades to unfiltered discovery, never
 * a dead end. Distances appear only when coordinates are real.
 */
import React, {useEffect, useMemo, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {
  BottomSheet,
  Button,
  EmptyState,
  ErrorState,
  FilterChip,
  ListSkeleton,
  Screen,
  SearchField,
  ShopCard,
  Text,
  useTheme,
} from '../../design-system';
import {haversineKm} from '../../core/geo';
import {toShopQueryInput, useDiscoveryStore} from '../../stores/discovery';
import {useLocationStore} from '../../services/location/locationStore';
import type {Shop, ShopSort} from '../../services/api/shops';
import {useShopsFeed} from './useShopsFeed';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerTabParamList, ConsumerStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<ConsumerTabParamList, 'Discover'>,
  NativeStackScreenProps<ConsumerStackParamList>
>;

const RADIUS_OPTIONS = [1, 5, 10, 25] as const;
const SORT_OPTIONS: {value: ShopSort; label: string}[] = [
  {value: 'distance', label: 'Distance'},
  {value: 'rating', label: 'Rating'},
  {value: 'name', label: 'Name'},
];

export function DiscoverScreen({navigation}: Props) {
  const theme = useTheme();
  const query = useDiscoveryStore(s => s.query);
  const filters = useDiscoveryStore(s => s.filters);
  const setQuery = useDiscoveryStore(s => s.setQuery);
  const setFilters = useDiscoveryStore(s => s.setFilters);
  const reset = useDiscoveryStore(s => s.reset);
  const locationStatus = useLocationStore(s => s.status);
  const coords = useLocationStore(s => s.coords);
  const requestLocation = useLocationStore(s => s.request);
  const [sheet, setSheet] = useState<'none' | 'distance'>('none');
  const feed = useShopsFeed();

  const composed = useMemo(
    () => toShopQueryInput({query, filters}, coords),
    [query, filters, coords],
  );

  // Debounced reload on query/filter changes.
  useEffect(() => {
    const timer = setTimeout(() => {
      feed.load(composed);
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composed]);

  return (
    <Screen scroll={false}>
      <View style={styles.searchRow}>
        <View style={styles.searchWrap}>
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Search shops, services, places"
            accessibilityLabel="Search print shops"
          />
        </View>
      </View>
      <FlatList
        data={feed.items}
        keyExtractor={item => item.id}
        refreshing={feed.refreshing}
        onRefresh={feed.refresh}
        onEndReached={() => feed.loadMore()}
        onEndReachedThreshold={0.4}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.chipsRow}>
            <FilterChip label="Open now" selected={filters.openNow} onToggle={() => setFilters({openNow: !filters.openNow})} />
            <FilterChip
              label="Color printing"
              selected={filters.colorCapable}
              onToggle={() => setFilters({colorCapable: !filters.colorCapable})}
            />
            <FilterChip
              label={filters.radiusKm === null ? 'Any distance' : `Within ${filters.radiusKm} km`}
              selected={filters.radiusKm !== null}
              onToggle={() => setSheet('distance')}
            />
            {SORT_OPTIONS.map(option => (
              <FilterChip
                key={option.value}
                label={`Sort: ${option.label}`}
                selected={filters.sort === option.value}
                onToggle={() => setFilters({sort: option.value})}
              />
            ))}
          </View>
        }
        ListEmptyComponent={
          feed.phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={4} />
            </View>
          ) : feed.phase === 'error' ? (
            <ErrorState message={feed.error?.message ?? 'Could not load shops.'} retryable onRetry={() => feed.load(composed)} />
          ) : (
            <EmptyState
              icon="search-off"
              title="No shops found"
              message={
                query !== ''
                  ? `No shops match "${query.trim()}". Try a different search or clear filters.`
                  : 'No shops match the current filters.'
              }
              actionLabel="Clear filters"
              onAction={reset}
            />
          )
        }
        ListFooterComponent={
          feed.loadingMore ? (
            <View style={styles.footer}>
              <ListSkeleton rows={1} />
            </View>
          ) : null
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
            }}
            onPress={() => navigation.navigate('ShopDetails', {shopId: item.id})}
          />
        )}
      />
      {(locationStatus === 'denied' || locationStatus === 'unavailable') && (
        <View style={[styles.locationBanner, {backgroundColor: theme.palette.brandFaint}]}>
          <Text variant="caption" color="secondary" style={styles.locationText}>
            Location off — showing shops everywhere.
          </Text>
          <Button label="Turn on" variant="ghost" onPress={() => requestLocation()} block={false} />
        </View>
      )}
      <BottomSheet visible={sheet === 'distance'} title="Distance" onClose={() => setSheet('none')}>
        <Text variant="body" color="secondary" style={styles.sheetIntro}>
          Radius search needs your location.
          {locationStatus !== 'granted' ? ' Turn it on below, or browse everywhere.' : ''}
        </Text>
        <View style={styles.sheetOptions}>
          <FilterChip
            label="Any distance"
            selected={filters.radiusKm === null}
            onToggle={() => {
              setFilters({radiusKm: null});
              setSheet('none');
            }}
          />
          {RADIUS_OPTIONS.map(km => (
            <FilterChip
              key={km}
              label={`Within ${km} km`}
              selected={filters.radiusKm === km}
              onToggle={() => {
                setFilters({radiusKm: filters.radiusKm === km ? null : km});
                setSheet('none');
              }}
            />
          ))}
        </View>
        {locationStatus !== 'granted' ? (
          <Button
            label="Turn on location"
            variant="secondary"
            icon="my-location"
            onPress={() => {
              requestLocation();
              setSheet('none');
            }}
            style={styles.sheetAction}
          />
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchRow: {
    marginTop: 8,
    marginBottom: 8,
  },
  searchWrap: {
    borderRadius: 12,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  listContent: {
    paddingBottom: 32,
  },
  skeletonWrap: {
    marginTop: 16,
  },
  footer: {
    marginTop: 8,
  },
  locationBanner: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  locationText: {
    flex: 1,
  },
  sheetIntro: {
    marginBottom: 16,
  },
  sheetOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  sheetAction: {
    marginTop: 16,
  },
});
