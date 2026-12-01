/**
 * Root navigator: boot gate → onboarding → auth → role destination.
 * Consumers land on the account overview in Phase 3; Phase 4 introduces
 * the consumer tab structure as screens become real.
 */
import React, {useEffect} from 'react';
import {StatusBar} from 'react-native';
import {NavigationContainer, useTheme as useNavTheme} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useTheme} from '../design-system';
import {RootStackParamList} from './types';
import {linking} from './linking';
import {BootstrapScreen} from '../screens/BootstrapScreen';
import {OnboardingScreen} from '../screens/onboarding/OnboardingScreen';
import {SignInScreen} from '../screens/auth/SignInScreen';
import {SignUpScreen} from '../screens/auth/SignUpScreen';
import {ForgotPasswordScreen} from '../screens/auth/ForgotPasswordScreen';
import {AccountOverviewScreen} from '../screens/account/AccountOverviewScreen';
import {ConsumerStack} from './consumer/ConsumerStack';
import {MerchantStack} from './merchant/MerchantStack';
import {AdminStack} from './admin/AdminStack';
import {useSessionStore} from '../stores/session';
import {useAppStore} from '../stores/app';
import {bootstrapApp} from '../services/boot';
import {loadPersistedSettings} from '../services/storage/settings';

const Stack = createNativeStackNavigator<RootStackParamList>();

function RootNavigator() {
  const booting = useAppStore(s => s.booting);
  const onboardingComplete = useAppStore(s => s.onboardingComplete);
  const setBooting = useAppStore(s => s.setBooting);
  const setOnboardingComplete = useAppStore(s => s.setOnboardingComplete);
  const setApiConfigured = useAppStore(s => s.setApiConfigured);
  const status = useSessionStore(s => s.status);
  const role = useSessionStore(s => s.user?.role ?? null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await bootstrapApp();
      const settings = await loadPersistedSettings();
      if (cancelled) {
        return;
      }
      setApiConfigured(result.apiConfigured);
      setOnboardingComplete(settings.onboardingComplete);
      setBooting(false);
      await useSessionStore.getState().restore();
    })();
    return () => {
      cancelled = true;
    };
  }, [setApiConfigured, setBooting, setOnboardingComplete]);

  if (booting || status === 'restoring') {
    return <BootstrapScreen />;
  }

  // Real role routing (Phase 14.3): the server defines roles at
  // /api/v1/me. Consumers are guests (no login) — the consumer app runs
  // without a session; shopkeepers/admins sign in from Profile.
  const merchantRole = role === 'owner' || role === 'operator' || role === 'staff';
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {!onboardingComplete ? (
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      ) : status === 'authenticated' && role === 'admin' ? (
        <>
          <Stack.Screen name="Admin" component={AdminStack} />
          <Stack.Screen name="AccountOverview" component={AccountOverviewScreen} />
        </>
      ) : status === 'authenticated' && merchantRole ? (
        <>
          <Stack.Screen name="Merchant" component={MerchantStack} />
          <Stack.Screen name="AccountOverview" component={AccountOverviewScreen} />
        </>
      ) : (
        <>
          {/* Guest consumer app — no login required. */}
          <Stack.Screen name="Consumer" component={ConsumerStack} />
          <Stack.Screen name="SignIn" component={SignInScreen} />
          <Stack.Screen name="SignUp" component={SignUpScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          <Stack.Screen name="AccountOverview" component={AccountOverviewScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

/** Navigation container with dark-mode aware theme and deep-link config. */
export function AppNavigator() {
  const theme = useTheme();
  const navTheme = useNavTheme();
  return (
    <NavigationContainer
      linking={linking}
      theme={{
        ...({colors: navThemeColors(theme.mode), fonts: navTheme.fonts} as typeof navTheme),
      }}>
      <StatusBar barStyle={theme.mode === 'dark' ? 'light-content' : 'dark-content'} />
      <RootNavigator />
    </NavigationContainer>
  );
}

function navThemeColors(mode: 'light' | 'dark') {
  const dark = mode === 'dark';
  return {
    primary: '#173BD6',
    background: dark ? '#0B1220' : '#F7F9FC',
    card: dark ? '#111A2E' : '#FFFFFF',
    text: dark ? '#F2F5FA' : '#0F1B33',
    border: dark ? '#23304A' : '#E2E8F0',
    notification: '#D14343',
  };
}
