import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_FILTERS, SERVICE_OPTIONS, toShopQueryInput, useDiscoveryStore} from '../../src/stores/discovery';

test('default discovery state is empty and unfiltered', () => {
  assert.equal(useDiscoveryStore.getState().query, '');
  assert.deepEqual(useDiscoveryStore.getState().filters, DEFAULT_FILTERS);
});

test('setQuery and setFilters update state; reset restores defaults', () => {
  const store = useDiscoveryStore.getState();
  store.setQuery('  bulk print  ');
  store.setFilters({openNow: true, radiusKm: 5, service: 'color_print'});
  assert.equal(useDiscoveryStore.getState().query, '  bulk print  ');
  assert.deepEqual(useDiscoveryStore.getState().filters, {
    openNow: true,
    service: 'color_print',
    radiusKm: 5,
    sort: 'nearest',
  });
  useDiscoveryStore.getState().reset();
  assert.equal(useDiscoveryStore.getState().query, '');
  assert.deepEqual(useDiscoveryStore.getState().filters, DEFAULT_FILTERS);
});

test('toShopQueryInput maps text, openNow and service filters', () => {
  const query = toShopQueryInput(
    {query: ' lamination ', filters: {...DEFAULT_FILTERS, openNow: true, service: 'color_print', sort: 'name'}},
    null,
  );
  assert.deepEqual(query, {search: 'lamination', openNow: true, service: 'color_print', sort: 'name'});
});

test('toShopQueryInput attaches real radius values only with coordinates', () => {
  const coords = {latitude: 19.076, longitude: 72.8777};
  const withRadius = toShopQueryInput({query: '', filters: {...DEFAULT_FILTERS, radiusKm: 10}}, coords);
  assert.equal(withRadius.latitude, 19.076);
  assert.equal(withRadius.longitude, 72.8777);
  assert.equal(withRadius.radius, 10);
  const withoutRadius = toShopQueryInput({query: '', filters: DEFAULT_FILTERS}, coords);
  assert.equal(withoutRadius.radius, undefined);
});

test('toShopQueryInput never fabricates a location or a nearest sort without coordinates', () => {
  const query = toShopQueryInput({query: '', filters: {...DEFAULT_FILTERS, radiusKm: 5}}, null);
  assert.equal(query.latitude, undefined);
  assert.equal(query.radius, undefined);
  assert.equal(query.sort, 'name', 'nearest without coords is rejected by the SaaS');
});

test('service options come from the SaaS allowlist', () => {
  assert.ok(SERVICE_OPTIONS.some(option => option.value === 'bw_print'));
  assert.ok(SERVICE_OPTIONS.some(option => option.value === 'laminate'));
});
