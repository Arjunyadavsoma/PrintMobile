/**
 * Session store (zustand). Framework-free: dependencies are injected
 * (tests) or resolved lazily from the service registry (app).
 *
 * Status model:
 *  - `restoring`      initial state; splash is shown while restoring
 *  - `authenticated`  a session (possibly degraded — token present but not
 *                      server-verified this run) exists
 *  - `unauthenticated` no usable session
 *
 * `verified === false` means the token exists but the server could not be
 * reached to confirm it; screens surface this honestly instead of showing
 * it as a normal signed-in state.
 */
import {create} from 'zustand';
import {AppError, toAppError} from '../core/errors';
import {createLogger, Logger} from '../core/logger';
import {TokenStorage} from '../core/tokenStorage';
import {getServices, isServicesRegistered} from '../services/registry';
import {AuthService} from '../services/api/authService';
import {Session, SignInInput, SignUpInput} from '../services/api/auth';

export type SessionStatus = 'restoring' | 'authenticated' | 'unauthenticated';

export interface SessionState {
  status: SessionStatus;
  session: Session | null;
  /** Server confirmed this session during the current app run. */
  verified: boolean;
  /** Last failed action error, for inline display. */
  error: AppError | null;
  pending: boolean;
}

export interface SessionActions {
  restore(): Promise<void>;
  signIn(input: SignInInput): Promise<void>;
  signUp(input: SignUpInput): Promise<void>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  resendEmailVerification(): Promise<void>;
  updateSession(session: Session): void;
  clearError(): void;
}

export type SessionStore = SessionState & SessionActions;

export interface SessionDeps {
  auth: AuthService;
  storage: TokenStorage;
  logger: Logger;
}

function resolveDeps(deps?: SessionDeps): SessionDeps {
  if (deps) {
    return deps;
  }
  const services = getServices();
  return {auth: services.auth, storage: services.storage, logger: services.logger};
}

/** Logger that never throws, used on error paths. */
function safeLogger(deps?: SessionDeps): Logger {
  if (deps) {
    return deps.logger;
  }
  if (isServicesRegistered()) {
    return getServices().logger;
  }
  return createLogger();
}

export function createSessionStore(deps?: SessionDeps) {
  return create<SessionStore>()((set, getState) => {
    const run = async <T>(action: (d: SessionDeps) => Promise<T>): Promise<T> => {
      const d = resolveDeps(deps);
      set({error: null});
      return action(d);
    };
    return {
      status: 'restoring',
      session: null,
      verified: false,
      error: null,
      pending: false,

      async restore() {
        if (!deps && !isServicesRegistered()) {
          // No server configured: nothing to restore.
          set({status: 'unauthenticated', session: null, verified: false});
          return;
        }
        const d = resolveDeps(deps);
        let token: string | null = null;
        try {
          token = await d.storage.getAccessToken();
        } catch (e) {
          d.logger.warn('session.restore: token storage read failed', {cause: String(e)});
          set({status: 'unauthenticated', session: null, verified: false});
          return;
        }
        if (token === null) {
          set({status: 'unauthenticated', session: null, verified: false});
          return;
        }
        try {
          const session = await d.auth.getSession();
          set({status: 'authenticated', session, verified: true, error: null});
        } catch (e) {
          const err = toAppError(e);
          if (err.kind === 'unauthorized' || err.kind === 'forbidden') {
            // Token rejected: clear it and continue signed out.
            await d.storage.setAccessToken(null).catch(() => undefined);
            set({status: 'unauthenticated', session: null, verified: false});
            return;
          }
          // Transient failure: keep the token, honestly mark unverified.
          d.logger.warn('session.restore: could not verify session', {kind: err.kind});
          set({status: 'authenticated', session: null, verified: false});
        }
      },

      async signIn(input) {
        set({pending: true, error: null});
        try {
          const session = await run(d => d.auth.signIn(input));
          const d = resolveDeps(deps);
          await d.storage.setAccessToken(session.accessToken);
          set({status: 'authenticated', session, verified: true, pending: false});
        } catch (e) {
          const err = toAppError(e);
          safeLogger(deps).warn('session.signIn failed', {kind: err.kind});
          set({error: err, pending: false});
          throw err;
        }
      },

      async signUp(input) {
        set({pending: true, error: null});
        try {
          const session = await run(d => d.auth.signUp(input));
          const d = resolveDeps(deps);
          await d.storage.setAccessToken(session.accessToken);
          set({status: 'authenticated', session, verified: true, pending: false});
        } catch (e) {
          const err = toAppError(e);
          safeLogger(deps).warn('session.signUp failed', {kind: err.kind});
          set({error: err, pending: false});
          throw err;
        }
      },

      async signOut() {
        const d = resolveDeps(deps);
        set({pending: true});
        try {
          await d.auth.signOut();
        } catch (e) {
          // Local sign-out must succeed even when the server call fails.
          d.logger.warn('session.signOut: server call failed; clearing locally anyway', {
            kind: toAppError(e).kind,
          });
        }
        await d.storage.setAccessToken(null).catch(() => undefined);
        set({status: 'unauthenticated', session: null, verified: false, pending: false, error: null});
      },

      async requestPasswordReset(email) {
        set({error: null});
        await run(d => d.auth.requestPasswordReset(email));
      },

      async resendEmailVerification() {
        set({error: null});
        await run(d => d.auth.resendEmailVerification());
      },

      updateSession(session) {
        set({session, status: 'authenticated', verified: true});
      },

      clearError() {
        if (getState().error !== null) {
          set({error: null});
        }
      },
    };
  });
}

/** Default store used by the app; deps resolve via the service registry. */
export const useSessionStore = createSessionStore();
