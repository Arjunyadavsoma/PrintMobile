/**
 * Shop discovery (real contract, Phase 14.4): search, real radius options
 * (1|3|5|10|25 km), open-now, service filters and page-based results from
 * `GET /api/shops/nearby`. Location is optional — without it, sort falls
 * back to name (the SaaS rejects `nearest` without coordinates).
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
import {formatPaiseAsINR} from '../../services/api/saas/types';
import {SERVICE_OPTIONS, toShopQueryInput, useDiscoveryStore} from '../../stores/discovery';
import {useLocationStore} from '../../services/location/locationStore';
import {useShopsFeed} from './useShopsFeed';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerTabParamList, ConsumerStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<ConsumerTabParamList, 'Discover'>,
  NativeStackScreenProps<ConsumerStackParamList>
>;

const RADII = [1, 3, 5, 10, 25] as const;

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
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder="Search shops, services, places"
          accessibilityLabel="Search print shops"
        />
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
              label={filters.service ? SERVICE_OPTIONS.find(option => option.value === filters.service)?.label ?? 'Service' : 'Any service'}
              selected={filters.service !== null}
              onToggle={() => setSheet('distance')}
            />
            <FilterChip
              label={filters.radiusKm === null ? 'Any distance' : `Within ${filters.radiusKm} km`}
              selected={filters.radiusKm !== null}
              onToggle={() => setSheet('distance')}
            />
            <FilterChip
              label={locationStatus === 'granted' && filters.sort === 'nearest' ? 'Sort: nearest' : 'Sort: name'}
              selected={locationStatus === 'granted' && filters.sort === 'nearest'}
              onToggle={() => setFilters({sort: filters.sort === 'nearest' ? 'name' : 'nearest'})}
            />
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
              message={query !== '' ? `No shops match "${query.trim()}".` : 'No shops match the current filters.'}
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
            onPress={() => navigation.navigate('ShopDetails', {slug: item.slug, summary: item})}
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
      <BottomSheet visible={sheet === 'distance'} title="Filters" onClose={() => setSheet('none')}>
        <Text variant="body" color="secondary" style={styles.sheetIntro}>
          Radius search needs your location. Service filters apply everywhere.
        </Text>
        <Text variant="subheading" style={styles.sheetSection}>
          Service
        </Text>
        <View style={styles.sheetOptions}>
          <FilterChip
            label="Any service"
            selected={filters.service === null}
            onToggle={() => setFilters({service: null})}
          />
          {SERVICE_OPTIONS.map(option => (
            <FilterChip
              key={option.value}
              label={option.label}
              selected={filters.service === option.value}
              onToggle={() => setFilters({service: filters.service === option.value ? null : option.value})}
            />
          ))}
        </View>
        <Text variant="subheading" style={styles.sheetSection}>
          Distance
        </Text>
        <View style={styles.sheetOptions}>
          <FilterChip
            label="Any distance"
            selected={filters.radiusKm === null}
            onToggle={() => setFilters({radiusKm: null})}
          />
          {RADII.map(km => (
            <FilterChip
              key={km}
              label={`Within ${km} km`}
              selected={filters.radiusKm === km}
              onToggle={() => setFilters({radiusKm: filters.radiusKm === km ? null : km})}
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
  sheetSection: {
    marginBottom: 8,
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
