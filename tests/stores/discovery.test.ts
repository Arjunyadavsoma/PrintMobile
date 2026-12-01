import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_FILTERS, toShopQueryInput, useDiscoveryStore} from '../../src/stores/discovery';

test('default discovery state is empty and unfiltered', () => {
  assert.equal(useDiscoveryStore.getState().query, '');
  assert.deepEqual(useDiscoveryStore.getState().filters, DEFAULT_FILTERS);
});

test('setQuery and setFilters update state; reset restores defaults', () => {
  const store = useDiscoveryStore.getState();
  store.setQuery('  bulk print  ');
  store.setFilters({openNow: true, radiusKm: 5});
  assert.equal(useDiscoveryStore.getState().query, '  bulk print  ');
  assert.deepEqual(useDiscoveryStore.getState().filters, {
    openNow: true,
    colorCapable: false,
    radiusKm: 5,
    sort: 'distance',
  });
  useDiscoveryStore.getState().reset();
  assert.equal(useDiscoveryStore.getState().query, '');
  assert.deepEqual(useDiscoveryStore.getState().filters, DEFAULT_FILTERS);
});

test('toShopQueryInput includes text search and toggles', () => {
  const query = toShopQueryInput(
    {query: ' lamination ', filters: {openNow: true, colorCapable: false, radiusKm: null, sort: 'rating'}},
    null,
  );
  assert.deepEqual(query, {query: 'lamination', openNow: true, colorCapable: false, sort: 'rating'});
});

test('toShopQueryInput attaches coordinates only when radius set', () => {
  const coords = {latitude: 19.076, longitude: 72.8777};
  const withRadius = toShopQueryInput(
    {query: '', filters: {...DEFAULT_FILTERS, radiusKm: 10}},
    coords,
  );
  assert.equal(withRadius.latitude, 19.076);
  assert.equal(withRadius.longitude, 72.8777);
  assert.equal(withRadius.radiusKm, 10);
  const withoutRadius = toShopQueryInput({query: '', filters: DEFAULT_FILTERS}, coords);
  assert.equal(withoutRadius.latitude, undefined);
  assert.equal(withoutRadius.radiusKm, undefined);
});

test('toShopQueryInput never fabricates a location when coordinates are absent', () => {
  const query = toShopQueryInput(
    {query: '', filters: {...DEFAULT_FILTERS, radiusKm: 5}},
    null,
  );
  assert.equal(query.latitude, undefined);
  assert.equal(query.longitude, undefined);
  assert.equal(query.radiusKm, undefined);
});
