import test from 'node:test';
import assert from 'node:assert/strict';
import {AppError} from '../../src/core/errors';
import {FetchInitLike, FetchLike, HttpResponseLike, Http, HttpRequest} from '../../src/core/http';

class FakeFetch {
  readonly calls: Array<{url: string; init: FetchInitLike}> = [];
  private handlers: FetchLike[] = [];

  push(status: number, body?: unknown): void {
    this.handlers.push(async () => envelope(status, body));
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

/** The REAL SaaS envelope (verified against source in Phase 14.1). */
function envelope(status: number, body?: unknown): HttpResponseLike {
  return {
    status,
    json: async () => Promise.resolve(body),
  };
}

function ok(data: unknown): {success: true; data: unknown} {
  return {success: true, data};
}

function fail(code: string, message: string, details?: unknown): {success: false; error: {code: string; message: string; details?: unknown}} {
  return {success: false, error: details === undefined ? {code, message} : {code, message, details}};
}

function request(overrides: Partial<HttpRequest>): HttpRequest {
  return {
    method: 'GET',
    url: 'https://saas.example/api/v1/ping',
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

test('success envelope: data is unwrapped from {success:true, data}', async () => {
  const fake = new FakeFetch();
  fake.push(200, ok({shop: 'campus-print'}));
  const http = new Http({fetchFn: fake.fetch});
  const result = await http.request<{shop: string}>(request({}));
  assert.deepEqual(result, {shop: 'campus-print'});
});

test('204 responses resolve without a body', async () => {
  const fake = new FakeFetch();
  fake.push(204);
  const http = new Http({fetchFn: fake.fetch});
  assert.equal(await http.request<void>(request({})), undefined);
});

test('error envelope: code, message and details are preserved', async () => {
  const fake = new FakeFetch();
  fake.push(400, fail('VALIDATION_ERROR', 'copies: must be 1..100', {issues: []}));
  const http = new Http({fetchFn: fake.fetch});
  await assert.rejects(http.request(request({})), (e: unknown) => {
    const err = expectAppError(e);
    assert.equal(err.kind, 'validation');
    assert.equal(err.status, 400);
    assert.equal(err.code, 'VALIDATION_ERROR');
    assert.equal(err.message, 'copies: must be 1..100');
    return true;
  });
});

test('401 unauthorized; 403 forbidden; 404 not_found; 429 rate_limited', async () => {
  const fake = new FakeFetch();
  const http = new Http({fetchFn: fake.fetch});
  fake.push(401, fail('UNAUTHORIZED', 'Invalid or expired token'));
  await assert.rejects(http.request(request({})), (e: unknown) => {
    assert.equal(expectAppError(e).kind, 'unauthorized');
    return true;
  });
  fake.push(403, fail('FORBIDDEN', 'Role is not permitted'));
  await assert.rejects(http.request(request({})), (e: unknown) => {
    assert.equal(expectAppError(e).kind, 'forbidden');
    return true;
  });
  fake.push(404, fail('NOT_FOUND', 'Shop not found'));
  await assert.rejects(http.request(request({})), (e: unknown) => {
    assert.equal(expectAppError(e).kind, 'not_found');
    return true;
  });
  fake.push(429, fail('RATE_LIMITED', 'Too many attempts'));
  await assert.rejects(http.request(request({})), (e: unknown) => {
    assert.equal(expectAppError(e).kind, 'rate_limited');
    return true;
  });
});

test('non-envelope failure bodies still map to a kind', async () => {
  const fake = new FakeFetch();
  fake.push(500, {});
  const http = new Http({fetchFn: fake.fetch});
  await assert.rejects(http.request(request({})), (e: unknown) => {
    assert.equal(expectAppError(e).kind, 'server');
    return true;
  });
});

test('a 2xx without the envelope is rejected, not guessed as success', async () => {
  const fake = new FakeFetch();
  fake.push(200, {unexpected: true});
  const http = new Http({fetchFn: fake.fetch});
  await assert.rejects(http.request(request({})), (e: unknown) => {
    assert.equal(expectAppError(e).kind, 'api');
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
  await assert.rejects(http.request(request({timeoutMs: 25})), (e: unknown) => {
    assert.equal(expectAppError(e).kind, 'timeout');
    return true;
  });
});

test('retry=once retries transient failures a single time', async () => {
  const fake = new FakeFetch();
  fake.push(503, fail('SERVER_ERROR', 'Temporarily unavailable'));
  fake.push(200, ok({recovered: true}));
  const http = new Http({fetchFn: fake.fetch});
  const result = await http.request<{recovered: boolean}>(request({retry: 'once'}));
  assert.deepEqual(result, {recovered: true});
  assert.equal(fake.callCount, 2);
});

test('retry=once does not retry twice', async () => {
  const fake = new FakeFetch();
  fake.push(503, fail('SERVER_ERROR', 'down'));
  fake.push(503, fail('SERVER_ERROR', 'still down'));
  const http = new Http({fetchFn: fake.fetch});
  await assert.rejects(http.request(request({retry: 'once'})));
  assert.equal(fake.callCount, 2, 'exactly one retry');
});

test('retry=never fails immediately on transient failures', async () => {
  const fake = new FakeFetch();
  fake.push(503, fail('SERVER_ERROR', 'Temporarily unavailable'));
  const http = new Http({fetchFn: fake.fetch});
  await assert.rejects(http.request(request({retry: 'never'})));
  assert.equal(fake.callCount, 1);
});

test('request headers, method and body are passed through verbatim', async () => {
  const fake = new FakeFetch();
  fake.push(200, ok({done: true}));
  const http = new Http({fetchFn: fake.fetch});
  await http.request(
    request({
      method: 'POST',
      url: 'https://saas.example/api/v1/auth/login',
      headers: {'Content-Type': 'application/json', 'X-Order-Token': 'tok-123'},
      body: JSON.stringify({email: 'a@example.com', password: 'x'}),
    }),
  );
  const call = fake.lastCall();
  assert.equal(call.url, 'https://saas.example/api/v1/auth/login');
  assert.equal(call.init.method, 'POST');
  assert.equal(call.init.headers?.['X-Order-Token'], 'tok-123');
  assert.equal(call.init.body, JSON.stringify({email: 'a@example.com', password: 'x'}));
});
