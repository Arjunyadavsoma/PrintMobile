/**
 * Canonical SaaS contract layer barrel — the single source of truth for
 * Android ↔ SaaS integration (Phase 14.1). Old contract-v1 modules are
 * retired as their screens are rewired in Phases 14.3–14.11.
 */
export * from './types';
export {authApi} from './authApi';
export type {UserSession, RegisterShopInput} from './authApi';
export {shopsApi} from './shopsApi';
export type {NearbyShop, ShopListItem, ShopInfo, NearbyPage, NearbyQuery, ShopPricingSummary} from './shopsApi';
export {
  ordersApi,
  MAX_FILE_BYTES,
  MAX_ORDER_BYTES,
  CHUNK_SIZE,
} from './ordersApi';
export type {
  UploadInitResult,
  UploadSessionStatus,
  CompleteUploadResult,
  PrintSpecInput,
  SpecResult,
  Quote,
  QuotePriceLine,
  PlaceOrderInput,
  PlaceOrderResult,
  CheckoutResult,
  PaymentSubmitInput,
  PaymentSubmitResult,
  TrackedOrder,
  TrackedOrderFile,
} from './ordersApi';
export {merchantApi} from './merchantApi';
export type {MerchantOrder, MerchantOrderFile, MerchantJob, MerchantAnalytics, MerchantShopProfile, MerchantShopPatch} from './merchantApi';
export {devicesApi} from './devicesApi';
export type {MerchantDevice, DeviceDetail, PairingTicket, DeviceCommandReceipt} from './devicesApi';
export {adminApi} from './adminApi';
export type {AdminOverview, AdminShopRecord, AdminOrderRecord} from './adminApi';
