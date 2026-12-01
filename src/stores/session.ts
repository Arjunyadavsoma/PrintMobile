/**
 * Session store — the REAL SaaS auth model (Phase 14.3).
 * Source: /api/v1/auth/* (login/register/refresh/logout), /api/v1/me.
 *
 * - Access token: 900 s JWT; the API client attaches it automatically.
 * - Refresh token: rotating, 30 d, one-time use — the persisted secret.
 * - restore(): refresh → new access token → GET /api/v1/me (the server,
 *   not the client, defines the role).
 * - Roles: owner | operator | staff → merchant app; admin → admin app.
 *   The SaaS has no customer email/password login (customers are guests
 *   with per-order tokens) — the consumer app works without signing in.
 */

import {create} from 'zustand';
import {AppError, toAppError} from '../core/errors';
import {createLogger, Logger} from '../core/logger';
import {TokenStorage} from '../core/tokenStorage';
import {getServices, isServicesRegistered} from '../services/registry';
import {ApiClient} from '../services/api/client';
import {authApi, UserSession, RegisterShopInput} from '../services/api/saas/authApi';
import {UserRole} from '../services/api/saas/types';

export type SessionStatus = 'restoring' | 'authenticated' | 'unauthenticated';

export interface SessionUser {
  id: string;
  email: string;
  role: UserRole;
  shopId: string | null;
}

export interface SessionState {
  status: SessionStatus;
  user: SessionUser | null;
  verified: boolean;
  error: AppError | null;
  pending: boolean;
  restore(): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  registerShop(input: RegisterShopInput): Promise<void>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  resetPassword(token: string, newPassword: string): Promise<void>;
  /** Fresh access token (auto-refresh when expired). Null when signed out. */
  getAccessToken(): Promise<string | null>;
  clearError(): void;
}

export interface AuthDeps {
  api: ApiClient;
  storage: TokenStorage;
  logger: Logger;
}

export function createSessionStore(deps?: AuthDeps) {
  const resolve = (): AuthDeps | null => {
    if (deps) {
      return deps;
    }
    if (!isServicesRegistered()) {
      return null;
    }
    try {
      return getServices();
    } catch {
      return null;
    }
  };

  return create<SessionState>()((set, getState) => {
    let accessToken: string | null = null;
    let refreshToken: string | null = null;
    let refreshing: Promise<string | null> | null = null;

    const applySession = (session: UserSession) => {
      accessToken = session.accessToken;
      refreshToken = session.refreshToken;
      set({
        status: 'authenticated',
        verified: true,
        user: {id: session.user.id, email: session.user.email, role: session.user.role, shopId: session.user.shopId},
        error: null,
      });
    };

    const clearSession = () => {
      accessToken = null;
      refreshToken = null;
      set({status: 'unauthenticated', user: null, verified: false});
    };

    const doRefresh = async (d: AuthDeps): Promise<string | null> => {
      if (refreshToken === null) {
        return null;
      }
      try {
        const tokens = await authApi.refresh(d.api, refreshToken);
        accessToken = tokens.accessToken;
        refreshToken = tokens.refreshToken;
        await d.storage.setAccessToken(tokens.refreshToken).catch(() => undefined);
        return tokens.accessToken;
      } catch (e) {
        const err = toAppError(e);
        if (err.kind === 'unauthorized') {
          // Refresh token expired/revoked/replayed — the session is over.
          await d.storage.setAccessToken(null).catch(() => undefined);
          clearSession();
          return null;
        }
        // Transient refresh failure: the caller surfaces the 401 honestly.
        throw err;
      }
    };

    return {
      status: 'restoring',
      user: null,
      verified: false,
      error: null,
      pending: false,

      async restore() {
        const d = resolve();
        if (!d) {
          clearSession();
          return;
        }
        let stored: string | null = null;
        try {
          stored = await d.storage.getAccessToken();
        } catch {
          clearSession();
          return;
        }
        if (stored === null) {
          clearSession();
          return;
        }
        // The persisted secret is the rotating refresh token.
        refreshToken = stored;
        try {
          const access = await doRefresh(d);
          if (access === null) {
            return;
          }
          const me = await authApi.getMe(d.api);
          set({
            status: 'authenticated',
            verified: true,
            user: {id: me.id, email: me.email, role: me.role, shopId: me.shopId},
          });
        } catch (e) {
          const err = toAppError(e);
          createLogger().warn('session.restore failed', {kind: err.kind});
          if (err.kind === 'unauthorized') {
            await d.storage.setAccessToken(null).catch(() => undefined);
            clearSession();
            return;
          }
          // Transient offline: keep the refresh token for the next launch,
          // but never claim a verified session.
          set({status: 'unauthenticated', verified: false});
        }
      },

      async signIn(email, password) {
        const d = resolve();
        if (!d) {
          throw new AppError('not_configured', 'No Printelyx server is configured.');
        }
        set({pending: true, error: null});
        try {
          const session = await authApi.login(d.api, {email: email.trim(), password});
          applySession(session);
          await d.storage.setAccessToken(session.refreshToken).catch(() => undefined);
          set({pending: false});
        } catch (e) {
          set({error: toAppError(e), pending: false, status: 'unauthenticated'});
          throw toAppError(e);
        }
      },

      async registerShop(input) {
        const d = resolve();
        if (!d) {
          throw new AppError('not_configured', 'No Printelyx server is configured.');
        }
        set({pending: true, error: null});
        try {
          const session = await authApi.register(d.api, input);
          applySession(session);
          await d.storage.setAccessToken(session.refreshToken).catch(() => undefined);
          set({pending: false});
        } catch (e) {
          set({error: toAppError(e), pending: false, status: 'unauthenticated'});
          throw toAppError(e);
        }
      },

      async signOut() {
        const d = resolve();
        set({pending: true});
        if (d && refreshToken !== null) {
          try {
            await authApi.logout(d.api, refreshToken);
          } catch (e) {
            createLogger().warn('session.signOut: server call failed; clearing locally anyway', {
              kind: toAppError(e).kind,
            });
          }
        }
        if (d) {
          await d.storage.setAccessToken(null).catch(() => undefined);
        }
        clearSession();
        set({pending: false, error: null});
      },

      async requestPasswordReset(email) {
        const d = resolve();
        if (!d) {
          throw new AppError('not_configured', 'No Printelyx server is configured.');
        }
        set({error: null});
        await authApi.requestPasswordReset(d.api, email.trim());
      },

      async resetPassword(token, newPassword) {
        const d = resolve();
        if (!d) {
          throw new AppError('not_configured', 'No Printelyx server is configured.');
        }
        set({error: null});
        await authApi.resetPassword(d.api, {token: token.trim(), newPassword});
      },

      async getAccessToken() {
        if (getState().status !== 'authenticated' || accessToken === null) {
          return null;
        }
        const exp = decodeJwtExp(accessToken);
        const now = Math.floor(Date.now() / 1000);
        if (exp !== null && exp - 30 > now) {
          return accessToken;
        }
        const d = resolve();
        if (!d) {
          return null;
        }
        refreshing =
          refreshing ??
          doRefresh(d).finally(() => {
            refreshing = null;
          });
        return refreshing;
      },

      clearError() {
        if (getState().error !== null) {
          set({error: null});
        }
      },
    };
  });
}

/** Decode a JWT's exp (unix seconds) — pure, unit tested. */
export function decodeJwtExp(token: string): number | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  try {
    const normalized = parts[1]!.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    const payload = JSON.parse(decodeBase64(padded)) as {exp?: unknown};
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

function decodeBase64(input: string): string {
  if (typeof atob === 'function') {
    return atob(input);
  }
  return Buffer.from(input, 'base64').toString('binary');
}

export const useSessionStore = createSessionStore();
