/**
 * AuthService: the app-facing port over the raw auth API. Screens and
 * stores depend on this interface, not on the HTTP client.
 */
import {ApiClient} from './client';
import {authApi, PasswordResetInput, Session, SignInInput, SignUpInput} from './auth';

export interface AuthService {
  signIn(input: SignInInput): Promise<Session>;
  signUp(input: SignUpInput): Promise<Session>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  completePasswordReset(input: PasswordResetInput): Promise<void>;
  resendEmailVerification(): Promise<void>;
  getSession(): Promise<Session>;
}

export function createAuthService(client: ApiClient): AuthService {
  return {
    signIn: input => authApi.signIn(client, input),
    signUp: input => authApi.signUp(client, input),
    signOut: () => authApi.signOut(client),
    requestPasswordReset: email => authApi.requestPasswordReset(client, email),
    completePasswordReset: input => authApi.completePasswordReset(client, input),
    resendEmailVerification: () => authApi.resendEmailVerification(client),
    getSession: () => authApi.getSession(client),
  };
}
