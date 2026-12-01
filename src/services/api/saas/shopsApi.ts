/**
 * SaaS public shop discovery — REAL contract (Phase 14.1).
 * Source: printshop-saas src/app/api/v1/shops/route.ts,
 * src/app/api/shops/nearby/route.ts (NOTE: nearby is NOT under /v1),
 * src/app/api/v1/shops/[slug]/route.ts.
 */

import {ApiClient} from '../client';

export interface ShopPricingSummary {
  bwA4PerPage: number;
  colorA4PerPage: number;
  minOrderValue: number;
}

export interface ShopListItem {
  id: string;
  name: string;
  slug: string;
  address: string;
  phone: string;
  upiId: string;
  paymentProvider: string;
  subscriptionTier: string;
  isActive: boolean;
  isOpen: boolean;
  waitMinutes: number | null;
  pricingSummary: ShopPricingSummary;
}

export interface NearbyShop {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
  distanceLabel: string | null;
  rating: null; // The SaaS has no ratings table — always null.
  reviewCount: number;
  openStatus: string;
  availableServices: string[];
  pricingSummary: ShopPricingSummary;
  phone: string;
  acceptingOrders: boolean;
  queueCount: number;
  waitMinutes: number | null;
}

export interface NearbyQuery {
  latitude?: number;
  longitude?: number;
  /** One of 1 | 3 | 5 | 10 | 25 (km). */
  radius?: 1 | 3 | 5 | 10 | 25;
  search?: string;
  openNow?: boolean;
  service?: string;
  sort?: 'nearest' | 'name';
  page?: number;
  limit?: number;
}

export interface NearbyPage {
  locatedCount: number;
  shops: NearbyShop[];
  pagination: {page: number; limit: number; total: number; totalPages: number; hasNext: boolean; truncated: boolean};
}

export interface ShopInfo {
  id: string;
  name: string;
  slug: string;
  upiId: string;
  paymentProvider: string;
  pricingConfig: unknown;
  timezone: string;
  privacy: {
    filesPrivateByDefault: boolean;
    downloadUrlsExpireSeconds: number;
    autoDeleteAfterCollectSeconds: number;
    autoDeleteCronHours: number;
  };
}

export const shopsApi = {
  async listShops(
    client: ApiClient,
    query: {q?: string; limit?: number; offset?: number} = {},
  ): Promise<{shops: ShopListItem[]; pagination: {limit: number; offset: number; hasNext: boolean; total: number}}> {
    const data = await client.get<unknown>('/api/v1/shops', {
      q: query.q,
      limit: query.limit,
      offset: query.offset,
    });
    const page = data as {
      shops?: unknown[];
      pagination?: {limit?: number; offset?: number; hasNext?: boolean; total?: number};
    } | null;
    if (!page || !Array.isArray(page.shops)) {
      throw new TypeError('Shops list returned an invalid payload');
    }
    return {
      shops: page.shops as ShopListItem[],
      pagination: {
        limit: page.pagination?.limit ?? query.limit ?? 20,
        offset: page.pagination?.offset ?? query.offset ?? 0,
        hasNext: page.pagination?.hasNext ?? false,
        total: page.pagination?.total ?? page.shops.length,
      },
    };
  },

  /** NOTE: /api/shops/nearby is NOT under /v1 — verified against source. */
  async nearbyShops(client: ApiClient, query: NearbyQuery = {}): Promise<NearbyPage> {
    const data = await client.get<unknown>('/api/shops/nearby', {
      lat: query.latitude,
      lng: query.longitude,
      radius: query.radius,
      search: query.search,
      openNow: query.openNow === undefined ? undefined : String(query.openNow),
      service: query.service,
      sort: query.sort,
      page: query.page,
      limit: query.limit,
    });
    const page = data as Partial<NearbyPage> | null;
    if (!page || !Array.isArray(page.shops) || !page.pagination) {
      throw new TypeError('Nearby shops returned an invalid payload');
    }
    return page as NearbyPage;
  },

  async getShopInfo(client: ApiClient, slug: string): Promise<ShopInfo> {
    const data = await client.get<unknown>(`/api/v1/shops/${encodeURIComponent(slug)}`);
    const shop = data as Partial<ShopInfo> | null;
    if (!shop || typeof shop.id !== 'string' || typeof shop.slug !== 'string') {
      throw new TypeError('Shop info returned an invalid payload');
    }
    return shop as ShopInfo;
  },
};
