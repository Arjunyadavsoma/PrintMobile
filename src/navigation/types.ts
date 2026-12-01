/**
 * Route param lists for the whole application.
 *
 * Screen components consume these via `NativeStackScreenProps<...>` /
 * `BottomTabScreenProps<...>`; the pure test suite never imports this
 * file. The single type import from @react-navigation is type-only and
 * erased at runtime.
 */
import type {NavigatorScreenParams} from '@react-navigation/native';

export type AuthStackParamList = {
  Onboarding: undefined;
  SignIn: {email?: string} | undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
};

export type ConsumerTabParamList = {
  Home: undefined;
  Discover: undefined;
  Orders: undefined;
  Notifications: undefined;
  Profile: undefined;
};

export type ConsumerStackParamList = {
  ConsumerTabs: NavigatorScreenParams<ConsumerTabParamList> | undefined;
  ShopDetails: {slug: string; summary?: import('../services/api/saas/shopsApi').NearbyShop} | undefined;
  DocumentUpload: {slug: string} | undefined;
  PrintConfiguration: {slug: string} | undefined;
  DocumentPreview: {slug: string; documentId: string} | undefined;
  PriceSummary: {slug: string} | undefined;
  Checkout: {slug: string} | undefined;
  OrderConfirmation: {orderId: string} | undefined;
  OrderDetails: {orderId: string} | undefined;
  NotificationSettings: undefined;
  Support: undefined;
};

export type MerchantTabParamList = {
  MerchantDashboard: undefined;
  MerchantOrders: undefined;
  MerchantShop: undefined;
  MerchantSettings: undefined;
};

export type MerchantStackParamList = {
  MerchantTabs: NavigatorScreenParams<MerchantTabParamList> | undefined;
  MerchantOrderDetails: {orderId: string} | undefined;
  MerchantShopProfile: undefined;
  MerchantPricing: undefined;
  MerchantAnalytics: undefined;
  MerchantNotificationSettings: undefined;
  MerchantPrinters: undefined;
  MerchantPrintQueue: {deviceId: string} | undefined;
};

export type AdminStackParamList = {
  AdminOverview: undefined;
  AdminShops: undefined;
  AdminUsers: undefined;
  AdminOrders: undefined;
  AdminPayments: undefined;
  AdminConfig: undefined;
  AccountOverview: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  SignIn: {email?: string} | undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  AccountOverview: undefined;
  Consumer: undefined;
  Merchant: undefined;
  Admin: undefined;
};

export const MAIN_TAB_LABELS = {
  Home: 'Home',
  Discover: 'Discover',
  Orders: 'Orders',
  Notifications: 'Alerts',
  Profile: 'Profile',
} as const;
