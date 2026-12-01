/**
 * Application bootstrap: loads persisted settings, configures the API
 * endpoint, and registers the real services (fetch API client, AsyncStorage
 * token storage, console logger). Safe to call again when the user changes
 * the server address (services are rebuilt).
 */
import {getEnv, isApiConfigured, productionUrlRejectionReason, setEnvironmentMode, setRuntimeApiBaseUrl} from '../config/env';
import {createLogger} from '../core/logger';
import {ApiClient} from './api/client';
import {registerServices} from './registry';
import {asyncStorageTokenStorage} from './storage/asyncStorage';
import {loadPersistedSettings, persistApiBaseUrl} from './storage/settings';
import {consoleSink} from './logging/consoleSink';

declare const __DEV__: boolean;

export interface BootResult {
  /** API endpoint resolved (settings or runtime override). */
  apiConfigured: boolean;
  apiBaseUrl: string;
}

export async function bootstrapApp(): Promise<BootResult> {
  // Phase 15.1: release builds enforce the production URL rules BEFORE any
  // persisted setting is restored (fail-safe against cleartext/localhost).
  setEnvironmentMode(__DEV__ ? 'development' : 'production');
  const settings = await loadPersistedSettings();
  if (settings.apiBaseUrl !== null) {
    if (setRuntimeApiBaseUrl(settings.apiBaseUrl)) {
      // accepted
    } else {
      // A persisted URL that the current build channel rejects (e.g. a dev
      // URL restored into a release build) must fail SAFE: clear it and stay
      // unconfigured instead of silently talking to a non-production host.
      const reason = productionUrlRejectionReason(settings.apiBaseUrl) ?? 'invalid';
      setRuntimeApiBaseUrl(null);
      await persistApiBaseUrl(null);
      const rejectLogger = createLogger(consoleSink, __DEV__ ? 'debug' : 'warn');
      rejectLogger.warn('boot: persisted API URL rejected for production use', {reason});
      return {apiConfigured: false, apiBaseUrl: ''};
    }
  }
  const logger = createLogger(consoleSink, __DEV__ ? 'debug' : 'warn');
  if (!isApiConfigured()) {
    logger.info('boot: no API endpoint configured yet');
    return {apiConfigured: false, apiBaseUrl: ''};
  }
  const client = new ApiClient(getEnv().apiBaseUrl);
  // The client pulls fresh access tokens from the session store (auto-refresh).
  const {useSessionStore} = require('./../stores/session');
  client.setTokenGetter(() => useSessionStore.getState().getAccessToken());
  registerServices({
    api: client,
    storage: asyncStorageTokenStorage,
    logger,
  });
  logger.info('boot: services registered', {apiBaseUrl: getEnv().apiBaseUrl});
  return {apiConfigured: true, apiBaseUrl: getEnv().apiBaseUrl};
}
