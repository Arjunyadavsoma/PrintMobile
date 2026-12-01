/**
 * Discovery session state: search query and active filters, shared by the
 * home and discover surfaces. Pure TS (zustand) — unit tested.
 */
import {create} from 'zustand';
import type {NearbyQuery} from '../services/api/saas/shopsApi';

export interface DiscoveryFilters {
  openNow: boolean;
  /** SaaS service allowlist key (e.g. 'bw_print'), null = any service. */
  service: string | null;
  /** REAL radius values accepted by /api/shops/nearby: 1 | 3 | 5 | 10 | 25 km. */
  radiusKm: 1 | 3 | 5 | 10 | 25 | null;
  sort: 'nearest' | 'name';
}

export const DEFAULT_FILTERS: DiscoveryFilters = {
  openNow: false,
  service: null,
  radiusKm: null,
  sort: 'nearest',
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

/** SaaS service allowlist (verified in register route + nearby filter). */
export const SERVICE_OPTIONS = [
  {value: 'bw_print', label: 'B&W printing'},
  {value: 'color_print', label: 'Color printing'},
  {value: 'a3_print', label: 'A3 printing'},
  {value: 'scan', label: 'Scanning'},
  {value: 'laminate', label: 'Lamination'},
  {value: 'binding', label: 'Binding'},
  {value: 'photo_print', label: 'Photo printing'},
] as const;

/**
 * Translate session discovery state into a REAL /api/shops/nearby query.
 * Coordinates apply only when they exist; without location the sort falls
 * back to name (the SaaS rejects `nearest` without coords).
 */
export function toShopQueryInput(
  state: {query: string; filters: DiscoveryFilters},
  coords: {latitude: number; longitude: number} | null,
): NearbyQuery {
  const hasCoords = coords !== null;
  const query: NearbyQuery = {
    search: state.query.trim() === '' ? undefined : state.query.trim(),
    openNow: state.filters.openNow || undefined,
    service: state.filters.service ?? undefined,
    sort: hasCoords && state.filters.sort === 'nearest' ? 'nearest' : 'name',
  };
  if (hasCoords && state.filters.radiusKm !== null) {
    query.latitude = coords.latitude;
    query.longitude = coords.longitude;
    query.radius = state.filters.radiusKm;
  }
  return query;
}
