import test from 'node:test';
import assert from 'node:assert/strict';
import {AppError} from '../../src/core/errors';
import {InMemoryTokenStorage} from '../../src/core/tokenStorage';
import {createLogger} from '../../src/core/logger';
import {createSessionStore} from '../../src/stores/session';
import {AuthService} from '../../src/services/api/authService';
import {Session} from '../../src/services/api/auth';

const SESSION: Session = {
  user: {id: 'u1', name: 'Arjun Yadav', email: 'arjun@example.com', role: 'consumer', emailVerified: true},
  accessToken: 'token-1',
};

/** Scripted fake auth service for store tests. */
class FakeAuthService implements Partial<AuthService> {
  storedToken: string | null = null;
  private getSessionImpl: (token: string | null) => Promise<Session>;

  constructor(getSessionImpl: (token: string | null) => Promise<Session>) {
    this.getSessionImpl = getSessionImpl;
  }

  async getSession(): Promise<Session> {
    return this.getSessionImpl(this.storedToken);
  }
}

function makeStore(auth: Partial<AuthService>) {
  const storage = new InMemoryTokenStorage();
  const fullAuth = auth as AuthService;
  const store = createSessionStore({auth: fullAuth, storage, logger: createLogger()});
  return {store, storage};
}

test('restore with no stored token ends unauthenticated', async () => {
  const {store} = makeStore(new FakeAuthService(async () => SESSION));
  await store.getState().restore();
  assert.equal(store.getState().status, 'unauthenticated');
  assert.equal(store.getState().session, null);
});

test('restore with a valid token verifies and authenticates', async () => {
  const auth = new FakeAuthService(async token => {
    assert.equal(token, 'token-1');
    return SESSION;
  });
  const {store, storage} = makeStore(auth);
  await storage.setAccessToken('token-1');
  auth.storedToken = 'token-1'; // the transport would send the stored token
  await store.getState().restore();
  assert.equal(store.getState().status, 'authenticated');
  assert.equal(store.getState().verified, true);
  assert.equal(store.getState().session?.user.id, 'u1');
});

test('restore with a rejected token clears it and signs out', async () => {
  const auth = new FakeAuthService(async () => {
    throw new AppError('unauthorized', 'Session expired');
  });
  const {store, storage} = makeStore(auth);
  await storage.setAccessToken('token-expired');
  await store.getState().restore();
  assert.equal(store.getState().status, 'unauthenticated');
  assert.equal(await storage.getAccessToken(), null, 'rejected token must be cleared');
});

test('restore with a transient failure keeps the token, unverified', async () => {
  const auth = new FakeAuthService(async () => {
    throw new AppError('network', 'A network error occurred.');
  });
  const {store, storage} = makeStore(auth);
  await storage.setAccessToken('token-1');
  await store.getState().restore();
  const state = store.getState();
  assert.equal(state.status, 'authenticated', 'offline users stay signed in');
  assert.equal(state.verified, false, 'honestly unverified');
  assert.equal(state.session, null, 'profile unknown until reachable');
  assert.equal(await storage.getAccessToken(), 'token-1');
});

test('signIn success stores the token and authenticates', async () => {
  const auth = {
    signIn: async () => SESSION,
    signOut: async () => undefined,
    getSession: async () => SESSION,
  };
  const {store, storage} = makeStore(auth);
  await store.getState().signIn({email: 'arjun@example.com', password: 'correct1'});
  const state = store.getState();
  assert.equal(state.status, 'authenticated');
  assert.equal(state.verified, true);
  assert.equal(await storage.getAccessToken(), 'token-1');
});

test('signIn failure surfaces the error and stores no token', async () => {
  const auth = {
    signIn: async () => {
      throw new AppError('unauthorized', 'Email or password is incorrect.');
    },
    signOut: async () => undefined,
    getSession: async () => SESSION,
  };
  const {store, storage} = makeStore(auth);
  store.setState({status: 'unauthenticated'}); // restore finished before sign-in
  await assert.rejects(store.getState().signIn({email: 'arjun@example.com', password: 'wrong1'}));
  const state = store.getState();
  assert.equal(state.status, 'unauthenticated');
  assert.equal(state.error?.message, 'Email or password is incorrect.');
  assert.equal(await storage.getAccessToken(), null);
  assert.equal(state.pending, false);
});

test('signOut always clears local state, even when the server call fails', async () => {
  const auth = {
    signIn: async () => SESSION,
    signOut: async () => {
      throw new AppError('network', 'A network error occurred.');
    },
    getSession: async () => SESSION,
  };
  const {store, storage} = makeStore(auth);
  await storage.setAccessToken('token-1');
  store.setState({status: 'authenticated', session: SESSION, verified: true});
  await store.getState().signOut();
  const state = store.getState();
  assert.equal(state.status, 'unauthenticated');
  assert.equal(state.session, null);
  assert.equal(await storage.getAccessToken(), null);
});

test('signUp success stores the session token', async () => {
  const auth = {
    signUp: async () => SESSION,
    signOut: async () => undefined,
    getSession: async () => SESSION,
  };
  const {store, storage} = makeStore(auth);
  await store.getState().signUp({name: 'Arjun Yadav', email: 'arjun@example.com', password: 'correct1'});
  assert.equal(store.getState().status, 'authenticated');
  assert.equal(await storage.getAccessToken(), 'token-1');
});

test('requestPasswordReset delegates the email and swallows nothing', async () => {
  let received: string | null = null;
  const auth = {
    requestPasswordReset: async (email: string) => {
      received = email;
    },
    signOut: async () => undefined,
    getSession: async () => SESSION,
  };
  const {store} = makeStore(auth);
  await store.getState().requestPasswordReset('arjun@example.com');
  assert.equal(received, 'arjun@example.com');
});
