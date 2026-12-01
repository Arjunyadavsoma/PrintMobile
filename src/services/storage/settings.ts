/**
 * Persisted app settings (AsyncStorage): the API server address and the
 * onboarding-completed flag.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL_KEY = 'printelyx.settings.apiBaseUrl';
const ONBOARDING_COMPLETE_KEY = 'printelyx.onboarding.complete';

export interface PersistedSettings {
  apiBaseUrl: string | null;
  onboardingComplete: boolean;
}

export async function loadPersistedSettings(): Promise<PersistedSettings> {
  try {
    const [apiBaseUrl, onboardingComplete] = await AsyncStorage.multiGet([API_BASE_URL_KEY, ONBOARDING_COMPLETE_KEY]);
    return {
      apiBaseUrl: apiBaseUrl?.[1] ?? null,
      onboardingComplete: onboardingComplete?.[1] === 'true',
    };
  } catch {
    // Storage failures must not block startup; defaults apply.
    return {apiBaseUrl: null, onboardingComplete: false};
  }
}

export async function persistApiBaseUrl(url: string | null): Promise<void> {
  if (url === null || url === '') {
    await AsyncStorage.removeItem(API_BASE_URL_KEY);
  } else {
    await AsyncStorage.setItem(API_BASE_URL_KEY, url);
  }
}

export async function persistOnboardingComplete(): Promise<void> {
  await AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, 'true');
}
