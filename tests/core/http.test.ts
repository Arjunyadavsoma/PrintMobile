import test from 'node:test';
import assert from 'node:assert/strict';
import {AppError} from '../../src/core/errors';
import {FetchInitLike, FetchLike, HttpResponseLike, Http, HttpRequest} from '../../src/core/http';

class FakeFetch {
  readonly calls: Array<{url: string; init: FetchInitLike}> = [];
  private handlers: FetchLike[] = [];

  push(status: number, body?: unknown): void {
    this.handlers.push(async () => jsonResponse(status, body));
  }

  pushHandler(handler: FetchLike): void {
    this.handlers.push(handler);
  }

  get callCount(): number {
    return this.calls.length;
  }

  lastCall(): {url: string; init: FetchInitLike} {
    const last = this.calls[this.calls.length - 1];
    assert.ok(last, 'expected at least one fetch call');
    return last;
  }

  fetch: FetchLike = async (url, init) => {
    this.calls.push({url, init});
    const handler = this.handlers.shift();
    assert.ok(handler, 'no handler queued for fetch call');
    return handler(url, init);
  };
}

function jsonResponse(status: number, body?: unknown): HttpResponseLike {
  return {
    status,
    json: async () => (body === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(body)),
  };
}

function request(overrides: Partial<HttpRequest>): HttpRequest {
  return {
    method: 'GET',
    url: 'https://api.example.com/ping',
    timeoutMs: 500,
    retry: 'never',
    retryBackoffMs: 1,
    ...overrides,
  };
}

function expectAppError(e: unknown): AppError {
  assert.ok(e instanceof AppError, `expected AppError, got: ${String(e)}`);
  return e;
}

test('success returns the parsed JSON body', async () => {
  const fake = new FakeFetch();
  fake.push(200, {id: 'shop-1', name: 'Campus Print'});
  const http = new Http({fetchFn: fake.fetch});
  const result = await http.request<{id: string; name: string}>(request({}));
  assert.deepEqual(result, {id: 'shop-1', name: 'Campus Print'});
});

test('204 responses resolve without calling json()', async () => {
  const fake = new FakeFetch();
  fake.push(204);
  const http = new Http({fetchFn: fake.fetch});
  const result = await http.request<void>(request({}));
  assert.equal(result, undefined);
});

test('non-2xx responses become AppError with backend code and message', async () => {
  const fake = new FakeFetch();
  fake.push(401, {error: {code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.'}});
  const http = new Http({fetchFn: fake.fetch});
  await assert.rejects(
    http.request(request({})),
    (e: unknown) => {
      const err = expectAppError(e);
      assert.equal(err.kind, 'unauthorized');
      assert.equal(err.status, 401);
      assert.equal(err.code, 'INVALID_CREDENTIALS');
      assert.equal(err.message, 'Email or password is incorrect.');
      return true;
    },
  );
});

test('non-2xx responses without a structured body still map to a kind', async () => {
  const fake = new FakeFetch();
  fake.push(500, {});
  const http = new Http({fetchFn: fake.fetch});
  await assert.rejects(http.request(request({})), (e: unknown) => {
    assert.equal(expectAppError(e).kind, 'server');
    return true;
  });
});

test('fetch rejections without abort become network errors', async () => {
  const fake = new FakeFetch();
  fake.pushHandler(async () => {
    throw new TypeError('Network request failed');
  });
  const http = new Http({fetchFn: fake.fetch});
  await assert.rejects(http.request(request({})), (e: unknown) => {
    assert.equal(expectAppError(e).kind, 'network');
    return true;
  });
});

test('requests time out when the server never responds', async () => {
  const fake = new FakeFetch();
  fake.pushHandler(
    (_url, init) =>
      new Promise<HttpResponseLike>((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
      }),
  );
  const http = new Http({fetchFn: fake.fetch});
  await assert.rejects(
    http.request(request({timeoutMs: 25})),
    (e: unknown) => {
      assert.ok(expectAppError(e).kind === 'timeout');
      return true;
    },
  );
});

test('retry=once retries transient failures a single time and then succeeds', async () => {
  const fake = new FakeFetch();
  fake.push(503, {error: {message: 'Temporarily unavailable'}});
  fake.push(200, {ok: true});
  const http = new Http({fetchFn: fake.fetch});
  const result = await http.request<{ok: boolean}>(request({retry: 'once'}));
  assert.deepEqual(result, {ok: true});
  assert.equal(fake.callCount, 2);
});

test('retry=once does not retry non-transient failures', async () => {
  const fake = new FakeFetch();
  fake.push(400, {error: {message: 'Bad request'}});
  const http = new Http({fetchFn: fake.fetch});
  await assert.rejects(http.request(request({retry: 'once'})));
  assert.equal(fake.callCount, 1);
});

test('retry=never fails immediately on transient failures', async () => {
  const fake = new FakeFetch();
  fake.push(503, {error: {message: 'Temporarily unavailable'}});
  const http = new Http({fetchFn: fake.fetch});
  await assert.rejects(http.request(request({retry: 'never'})));
  assert.equal(fake.callCount, 1);
});

test('request headers, method and body are passed through verbatim', async () => {
  const fake = new FakeFetch();
  fake.push(200, {done: true});
  const http = new Http({fetchFn: fake.fetch});
  await http.request(
    request({
      method: 'POST',
      url: 'https://api.example.com/orders',
      headers: {'Content-Type': 'application/json', 'Idempotency-Key': 'abc123'},
      body: JSON.stringify({shopId: 'shop-1'}),
    }),
  );
  const call = fake.lastCall();
  assert.equal(call.url, 'https://api.example.com/orders');
  assert.equal(call.init.method, 'POST');
  assert.equal(call.init.headers?.['Idempotency-Key'], 'abc123');
  assert.equal(call.init.body, JSON.stringify({shopId: 'shop-1'}));
});
