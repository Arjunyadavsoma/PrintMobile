/**
 * Service registry: the wiring point between the React Native bootstrap
 * (`src/services/boot.ts`) and the framework-free stores and logic.
 *
 * Pure TypeScript — stores resolve their dependencies lazily through
 * `getServices()` so they stay unit-testable under Node without React
 * Native. Bootstrap registers the real (AsyncStorage + fetch) services at
 * app start; tests inject fakes via `registerServices` or store factories.
 */
import {AppError} from '../core/errors';
import {Logger} from '../core/logger';
import {TokenStorage} from '../core/tokenStorage';
import {ApiClient} from './api/client';
import {ShopsService} from './api/shopsService';

export interface AppServices {
  api: ApiClient;
  shops: ShopsService;
  storage: TokenStorage;
  logger: Logger;
}

let services: AppServices | null = null;

/** Register services. The token getter is wired separately (boot). */
export function registerServices(next: AppServices): void {
  services = next;
}

export function isServicesRegistered(): boolean {
  return services !== null;
}

export function getServices(): AppServices {
  if (!services) {
    throw new AppError(
      'not_configured',
      'Application services are not initialized. The app is still starting, or no server address is configured.',
    );
  }
  return services;
}
