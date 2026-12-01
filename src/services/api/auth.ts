/**
 * Authentication API — contract v1.
 *
 * Endpoints are UNVERIFIED against the real Printelyx SaaS (TD-001). Shapes
 * below define what the Android client sends and expects; the matrix
 * documents them for reconciliation when the SaaS repository is connected.
 */

import {Role} from '../../core/types';
import {ApiClient} from './client';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  avatarUrl?: string | null;
  emailVerified: boolean;
}

export interface Session {
  user: User;
  accessToken: string;
  /** ISO-8601 expiry, when the backend provides one. */
  expiresAt?: string | null;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface PasswordResetInput {
  token: string;
  newPassword: string;
}

function requireSession(value: unknown): Session {
  const s = value as Partial<Session> | null | undefined;
  if (!s || typeof s.accessToken !== 'string' || s.accessToken === '' || !s.user) {
    throw new TypeError('Auth endpoint returned an invalid session payload');
  }
  return s as Session;
}

export const authApi = {
  async signIn(client: ApiClient, input: SignInInput): Promise<Session> {
    const body = await client.post<unknown>('/auth/sign-in', input);
    return requireSession(body);
  },

  async signUp(client: ApiClient, input: SignUpInput): Promise<Session> {
    const body = await client.post<unknown>('/auth/sign-up', input);
    return requireSession(body);
  },

  async signOut(client: ApiClient): Promise<void> {
    await client.post<unknown>('/auth/sign-out');
  },

  /** Always resolves to `void`; password reset must not reveal account existence. */
  async requestPasswordReset(client: ApiClient, email: string): Promise<void> {
    await client.post<unknown>('/auth/password-reset/request', {email});
  },

  async completePasswordReset(client: ApiClient, input: PasswordResetInput): Promise<void> {
    await client.post<unknown>('/auth/password-reset/complete', input);
  },

  /** Resend the verification email. Safe to call repeatedly. */
  async resendEmailVerification(client: ApiClient): Promise<void> {
    await client.post<unknown>('/auth/email-verification/resend');
  },

  /** Fetch the current session from the server (used on cold start). */
  async getSession(client: ApiClient): Promise<Session> {
    const body = await client.get<unknown>('/auth/session');
    return requireSession(body);
  },
};
