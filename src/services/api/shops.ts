/**
 * Shops API — contract v1 (see API_INTEGRATION_MATRIX.md).
 * UNVERIFIED against the real Printelyx SaaS (TD-001).
 */

import {ApiClient} from './client';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface OperatingHoursEntry {
  /** 0 = Sunday … 6 = Saturday (ISO-like day index). */
  day: number;
  opens: string;
  closes: string;
}

export interface ShopServiceItem {
  id: string;
  name: string;
  description?: string | null;
  /** Formatted price string exactly as the backend provides it. */
  basePrice?: string | null;
  supportsColor?: boolean;
}

export interface Shop {
  id: string;
  name: string;
  imageUrl?: string | null;
  coverImages?: string[] | null;
  verified: boolean;
  address: string;
  city?: string | null;
  location?: GeoPoint | null;
  phone?: string | null;
  email?: string | null;
  /** Only present when the backend actually provides ratings. */
  rating?: number | null;
  openNow?: boolean | null;
  operatingHours?: OperatingHoursEntry[] | null;
  services: ShopServiceItem[];
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export type ShopSort = 'distance' | 'rating' | 'name';

export interface ShopQuery {
  query?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  openNow?: boolean;
  colorCapable?: boolean;
  sort?: ShopSort;
  cursor?: string;
  limit?: number;
}

function requireShop(value: unknown): Shop {
  const shop = value as Partial<Shop> | null | undefined;
  if (!shop || typeof shop.id !== 'string' || typeof shop.name !== 'string') {
    throw new TypeError('Shops endpoint returned an invalid shop payload');
  }
  return shop as Shop;
}

function requirePage(value: unknown): Page<Shop> {
  const page = value as Partial<Page<Shop>> | null | undefined;
  if (!page || !Array.isArray(page.items)) {
    throw new TypeError('Shops endpoint returned an invalid page payload');
  }
  return {items: page.items.map(requireShop), nextCursor: page.nextCursor ?? null};
}

export const shopsApi = {
  async listShops(client: ApiClient, query: ShopQuery): Promise<Page<Shop>> {
    const data = await client.get<unknown>('/shops', {
      query: query.query,
      latitude: query.latitude,
      longitude: query.longitude,
      radiusKm: query.radiusKm,
      openNow: query.openNow,
      colorCapable: query.colorCapable,
      sort: query.sort,
      cursor: query.cursor,
      limit: query.limit,
    });
    return requirePage(data);
  },

  async getShop(client: ApiClient, shopId: string): Promise<Shop> {
    const data = await client.get<unknown>(`/shops/${encodeURIComponent(shopId)}`);
    return requireShop(data);
  },
};
