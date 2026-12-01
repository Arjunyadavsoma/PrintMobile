/**
 * Deep-link configuration. The `printelyx://` scheme is registered in the
 * Android manifest; route subscriptions extend as screens land.
 */
export const linking = {
  prefixes: ['printelyx://'],
  config: {
    screens: {
      Onboarding: 'onboarding',
      SignIn: 'sign-in',
      SignUp: 'sign-up',
      ForgotPassword: 'forgot-password',
      AccountOverview: 'account',
      Merchant: 'merchant',
      Consumer: {
        path: 'consumer',
        screens: {
          ShopDetails: 'shop/:shopId',
          DocumentUpload: 'shop/:shopId/upload',
          PrintConfiguration: 'shop/:shopId/configure',
          PriceSummary: 'shop/:shopId/summary',
          Checkout: 'shop/:shopId/checkout',
          OrderDetails: 'order/:orderId',
          OrderConfirmation: 'order/:orderId/confirmed',
        },
      },
    } satisfies Record<string, unknown>,
  },
};
