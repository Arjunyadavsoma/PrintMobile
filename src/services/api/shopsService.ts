/**
 * ShopsService: app-facing port over the shops API.
 */
import {ApiClient} from './client';
import {shopsApi, Shop, ShopQuery, Page} from './shops';

export type {Shop, ShopQuery, Page, ShopServiceItem, GeoPoint, OperatingHoursEntry, ShopSort} from './shops';

export interface ShopsService {
  listShops(query: ShopQuery): Promise<Page<Shop>>;
  getShop(shopId: string): Promise<Shop>;
}

export function createShopsService(client: ApiClient): ShopsService {
  return {
    listShops: query => shopsApi.listShops(client, query),
    getShop: shopId => shopsApi.getShop(client, shopId),
  };
}
