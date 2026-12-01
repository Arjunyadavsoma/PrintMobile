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
  Search: undefined;
  ShopDetails: {shopId: string} | undefined;
  DocumentUpload: {shopId: string} | undefined;
  PrintConfiguration: {shopId: string} | undefined;
  DocumentPreview: {shopId: string; documentId: string} | undefined;
  PriceSummary: {shopId: string} | undefined;
  Checkout: {shopId: string} | undefined;
  OrderConfirmation: {orderId: string} | undefined;
  OrderDetails: {orderId: string} | undefined;
  OrderTracking: {orderId: string} | undefined;
  Support: undefined;
  NotificationSettings: undefined;
};

export type MerchantStackParamList = {
  MerchantOrders: undefined;
  MerchantOrderDetails: {orderId: string} | undefined;
  MerchantShopProfile: undefined;
  MerchantPricing: undefined;
  MerchantPrinters: undefined;
  MerchantAnalytics: undefined;
  MerchantSettings: undefined;
};

export type AdminStackParamList = {
  AdminOverview: undefined;
  AdminShops: undefined;
  AdminUsers: undefined;
  AdminOrders: undefined;
  AdminPayments: undefined;
  AdminConfig: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  SignIn: {email?: string} | undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  AccountOverview: undefined;
  Consumer: undefined;
};

export const MAIN_TAB_LABELS = {
  Home: 'Home',
  Discover: 'Discover',
  Orders: 'Orders',
  Notifications: 'Alerts',
  Profile: 'Profile',
} as const;
