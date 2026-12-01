import test from 'node:test';
import assert from 'node:assert/strict';
import {createShopsService} from '../../../src/services/api/shopsService';
import {ApiHarness} from '../../support/apiHarness';

const SHOP = {
  id: 'shop-1',
  name: 'Campus Print',
  verified: true,
  address: '12 University Road, Pune',
  services: [{id: 'svc-1', name: 'B&W A4', basePrice: '₹2.00/page'}],
};

test('listShops encodes the full query string', async () => {
  const harness = new ApiHarness();
  const service = createShopsService(harness.client);
  harness.respondWith(200, {items: [SHOP], nextCursor: 'c2'});
  const page = await service.listShops({
    query: 'bulk print',
    latitude: 19.076,
    longitude: 72.8777,
    radiusKm: 10,
    openNow: true,
    colorCapable: true,
    sort: 'distance',
    limit: 20,
  });
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0]?.name, 'Campus Print');
  assert.equal(page.nextCursor, 'c2');
  assert.equal(
    harness.lastCall().url,
    'https://api.printelyx.example/shops?query=bulk%20print&latitude=19.076&longitude=72.8777&radiusKm=10&openNow=true&colorCapable=true&sort=distance&limit=20',
  );
});

test('listShops paginates with the cursor', async () => {
  const harness = new ApiHarness();
  const service = createShopsService(harness.client);
  harness.respondWith(200, {items: [SHOP], nextCursor: 'cursor-9'});
  await service.listShops({cursor: 'cursor-9'});
  assert.equal(
    harness.lastCall().url,
    'https://api.printelyx.example/shops?cursor=cursor-9',
  );
});

test('getShop fetches a single shop by id', async () => {
  const harness = new ApiHarness();
  const service = createShopsService(harness.client);
  harness.respondWith(200, SHOP);
  const shop = await service.getShop('shop-1');
  assert.equal(shop.id, 'shop-1');
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/shops/shop-1');
});

test('invalid shop payloads are rejected, not rendered', async () => {
  const harness = new ApiHarness();
  const service = createShopsService(harness.client);
  harness.respondWith(200, {items: [{name: 'no id'}]});
  await assert.rejects(service.listShops({}), TypeError);
});
