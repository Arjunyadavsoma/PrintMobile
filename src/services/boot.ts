/**
 * Application bootstrap: loads persisted settings, configures the API
 * endpoint, and registers the real services (fetch API client, AsyncStorage
 * token storage, console logger). Safe to call again when the user changes
 * the server address (services are rebuilt).
 */
import {getEnv, isApiConfigured, setRuntimeApiBaseUrl} from '../config/env';
import {createLogger} from '../core/logger';
import {ApiClient} from './api/client';
import {createShopsService} from './api/shopsService';
import {registerServices} from './registry';
import {asyncStorageTokenStorage} from './storage/asyncStorage';
import {loadPersistedSettings} from './storage/settings';
import {consoleSink} from './logging/consoleSink';

declare const __DEV__: boolean;

export interface BootResult {
  /** API endpoint resolved (settings or runtime override). */
  apiConfigured: boolean;
  apiBaseUrl: string;
}

export async function bootstrapApp(): Promise<BootResult> {
  const settings = await loadPersistedSettings();
  if (settings.apiBaseUrl !== null) {
    setRuntimeApiBaseUrl(settings.apiBaseUrl);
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
    shops: createShopsService(client),
    storage: asyncStorageTokenStorage,
    logger,
  });
  logger.info('boot: services registered', {apiBaseUrl: getEnv().apiBaseUrl});
  return {apiConfigured: true, apiBaseUrl: getEnv().apiBaseUrl};
}
