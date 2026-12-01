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
      Consumer: {
        path: 'consumer',
        screens: {
          ShopDetails: 'shop/:shopId',
        },
      },
    } satisfies Record<string, unknown>,
  },
};
