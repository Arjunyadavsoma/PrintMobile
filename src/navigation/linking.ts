/**
 * Deep-link configuration. The `printelyx://` scheme is registered in the
 * Android manifest; route subscriptions extend as screens land.
 */
import {RootStackParamList} from './types';

export const linking = {
  prefixes: ['printelyx://'],
  config: {
    screens: {
      Onboarding: 'onboarding',
      SignIn: 'sign-in',
      SignUp: 'sign-up',
      ForgotPassword: 'forgot-password',
      AccountOverview: 'account',
    } satisfies Record<keyof RootStackParamList, string | undefined>,
  },
};
