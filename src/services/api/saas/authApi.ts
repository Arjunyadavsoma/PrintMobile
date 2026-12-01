/**
 * SaaS auth API — the REAL contract (verified against source, Phase 14.1).
 * Source: printshop-saas src/app/api/v1/auth/**, src/lib/auth/jwt-auth.adapter.ts.
 *
 * Two identity spaces:
 *  - User JWTs (owner/operator/staff/admin) — merchants and admins.
 *  - Customer JWTs (role 'customer', shopId null) — minted on the web via
 *    Clerk Google sessions; Android does NOT integrate Clerk (documented
 *    blocker B-1) and uses the guest order-token flow instead.
 */

import {ApiClient} from '../client';
import {UserRole} from './types';

export interface UserSession {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    id: string;
    email: string;
    role: UserRole;
    shopId: string | null;
  };
}

export interface RegisterShopInput {
  email: string;
  password: string;
  phone: string;
  name: string;
  shopName: string;
  slug: string;
  description?: string;
  upiId: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude?: number | null;
  longitude?: number | null;
  services?: string[];
  paymentMethods?: 'upi' | 'cash' | 'both' | 'split';
}

export const authApi = {
  async login(client: ApiClient, input: {email: string; password: string}): Promise<UserSession> {
    const data = await client.post<unknown>('/api/v1/auth/login', input);
    return requireSession(data);
  },

  async register(client: ApiClient, input: RegisterShopInput): Promise<UserSession & {shop: {id: string; name: string; slug: string}}> {
    const data = await client.post<unknown>('/api/v1/auth/register', input);
    const session = requireSession(data);
    const shop = (data as {shop?: {id?: unknown; name?: unknown; slug?: unknown}}).shop;
    return {
      ...session,
      shop: {
        id: typeof shop?.id === 'string' ? shop.id : '',
        name: typeof shop?.name === 'string' ? shop.name : '',
        slug: typeof shop?.slug === 'string' ? shop.slug : '',
      },
    };
  },

  /** Rotating refresh: the old jti is consumed (one-time use). */
  async refresh(client: ApiClient, refreshToken: string): Promise<{accessToken: string; refreshToken: string}> {
    const data = await client.post<unknown>('/api/v1/auth/refresh', {refreshToken});
    const tokens = data as {accessToken?: unknown; refreshToken?: unknown} | null;
    if (!tokens || typeof tokens.accessToken !== 'string' || typeof tokens.refreshToken !== 'string') {
      throw new TypeError('Auth refresh returned an invalid payload');
    }
    return {accessToken: tokens.accessToken, refreshToken: tokens.refreshToken};
  },

  /** Idempotent; always succeeds. */
  async logout(client: ApiClient, refreshToken: string): Promise<{revoked: boolean}> {
    const data = await client.post<unknown>('/api/v1/auth/logout', {refreshToken});
    const revoked = (data as {revoked?: unknown} | null)?.revoked;
    return {revoked: revoked !== false};
  },

  /** Anti-enumeration: always `{sent: true}`. */
  async requestPasswordReset(client: ApiClient, email: string): Promise<void> {
    await client.post<unknown>('/api/v1/auth/forgot-password', {email});
  },

  async resetPassword(client: ApiClient, input: {token: string; newPassword: string}): Promise<void> {
    await client.post<unknown>('/api/v1/auth/reset-password', input);
  },

  async changePassword(client: ApiClient, input: {oldPassword: string; newPassword: string}): Promise<void> {
    await client.post<unknown>('/api/v1/me/password', input);
  },

  async getMe(client: ApiClient): Promise<{id: string; email: string; phone: string; role: UserRole; shopId: string | null}> {
    const data = await client.get<unknown>('/api/v1/me');
    const me = data as Record<string, unknown> | null;
    if (!me || typeof me.id !== 'string') {
      throw new TypeError('Auth session returned an invalid payload');
    }
    return me as {id: string; email: string; phone: string; role: UserRole; shopId: string | null};
  },

  async checkSlugAvailable(client: ApiClient, slug: string): Promise<{available: boolean; reason?: string}> {
    const data = await client.get<unknown>('/api/v1/auth/register/check-slug', {slug});
    const result = data as {available?: unknown; reason?: unknown} | null;
    return {
      available: result?.available === true,
      reason: typeof result?.reason === 'string' ? result.reason : undefined,
    };
  },
};

function requireSession(value: unknown): UserSession {
  const session = value as Partial<UserSession> | null | undefined;
  if (
    !session ||
    typeof session.accessToken !== 'string' ||
    typeof session.refreshToken !== 'string' ||
    !session.user ||
    typeof session.user.id !== 'string'
  ) {
    throw new TypeError('Auth endpoint returned an invalid session payload');
  }
  return session as UserSession;
}
