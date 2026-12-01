/**
 * Shared test harness: a scripted fake transport behind a real ApiClient.
 * Only used inside unit tests — there is no mock data layer in the product.
 */
import assert from 'node:assert/strict';
import {FetchInitLike, FetchLike, HttpResponseLike, Http} from '../../src/core/http';
import {ApiClient} from '../../src/services/api/client';

export function jsonResponse(status: number, body?: unknown): HttpResponseLike {
  return {
    status,
    json: async () => (body === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(body)),
  };
}

export interface FetchCall {
  url: string;
  init: FetchInitLike;
}

export class ApiHarness {
  readonly calls: FetchCall[] = [];
  readonly client: ApiClient;
  private readonly queue: Array<() => HttpResponseLike> = [];

  fetch: FetchLike = async (url, init) => {
    this.calls.push({url, init});
    const respond = this.queue.shift();
    if (!respond) {
      throw new Error('no queued response for fetch call');
    }
    return respond();
  };

  constructor(baseUrl = 'https://api.printelyx.example') {
    this.client = new ApiClient(baseUrl, new Http({fetchFn: this.fetch}));
  }

  respondWith(status: number, body?: unknown): void {
    this.queue.push(() => jsonResponse(status, body));
  }

  lastCall(): FetchCall {
    const last = this.calls[this.calls.length - 1];
    assert.ok(last, 'expected at least one fetch call');
    return last;
  }
}
