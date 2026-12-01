/**
 * Discovery session state: search query and active filters, shared by the
 * home and discover surfaces. Pure TS (zustand) — unit tested.
 */
import {create} from 'zustand';
import type {ShopQuery, ShopSort} from '../services/api/shops';

export interface DiscoveryFilters {
  openNow: boolean;
  colorCapable: boolean;
  radiusKm: number | null;
  sort: ShopSort;
}

export const DEFAULT_FILTERS: DiscoveryFilters = {
  openNow: false,
  colorCapable: false,
  radiusKm: null,
  sort: 'distance',
};

export interface DiscoveryState {
  query: string;
  filters: DiscoveryFilters;
  setQuery(query: string): void;
  setFilters(filters: Partial<DiscoveryFilters>): void;
  reset(): void;
}

export const useDiscoveryStore = create<DiscoveryState>()(set => ({
  query: '',
  filters: DEFAULT_FILTERS,
  setQuery: query => set({query}),
  setFilters: patch => set({filters: {...DEFAULT_FILTERS, ...patch}}),
  reset: () => set({query: '', filters: DEFAULT_FILTERS}),
}));

/**
 * Translate session discovery state into an API query. Location filters
 * apply only when real coordinates exist — an absent location never
 * fabricates a radius or a distance sort.
 */
export function toShopQueryInput(
  state: {query: string; filters: DiscoveryFilters},
  coords: {latitude: number; longitude: number} | null,
): ShopQuery {
  const query: ShopQuery = {
    query: state.query.trim() === '' ? undefined : state.query.trim(),
    openNow: state.filters.openNow,
    colorCapable: state.filters.colorCapable,
    sort: state.filters.sort,
  };
  if (coords && state.filters.radiusKm !== null) {
    query.latitude = coords.latitude;
    query.longitude = coords.longitude;
    query.radiusKm = state.filters.radiusKm;
  }
  return query;
}
