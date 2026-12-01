import test from 'node:test';
import assert from 'node:assert/strict';
import {directionsUrl, formatDistanceKm, haversineKm} from '../../src/core/geo';

test('haversineKm computes degree distances correctly', () => {
  // One degree of latitude is ~111.19 km.
  const oneDegreeLat = haversineKm({latitude: 0, longitude: 0}, {latitude: 1, longitude: 0});
  assert.ok(Math.abs(oneDegreeLat - 111.195) < 0.5, `got ${oneDegreeLat}`);
  // Zero distance is exactly zero.
  assert.equal(haversineKm({latitude: 12.34, longitude: 56.78}, {latitude: 12.34, longitude: 56.78}), 0);
  // Symmetry.
  const a = {latitude: 19.076, longitude: 72.8777};
  const b = {latitude: 28.6139, longitude: 77.209};
  assert.ok(Math.abs(haversineKm(a, b) - haversineKm(b, a)) < 1e-9);
});

test('haversineKm matches a known city pair (Mumbai–Delhi ≈ 1150 km)', () => {
  const km = haversineKm({latitude: 19.076, longitude: 72.8777}, {latitude: 28.6139, longitude: 77.209});
  assert.ok(km > 1120 && km < 1180, `got ${km}`);
});

test('formatDistanceKm renders meters below 1 km and rounded km above', () => {
  assert.equal(formatDistanceKm(0.4), '400 m');
  assert.equal(formatDistanceKm(0.999), '999 m');
  assert.equal(formatDistanceKm(3.25), '3.3 km');
  assert.equal(formatDistanceKm(3.24), '3.2 km');
  assert.equal(formatDistanceKm(12.4), '12 km');
});

test('directionsUrl encodes coordinates', () => {
  assert.equal(
    directionsUrl({latitude: 19.076, longitude: 72.8777}),
    'https://www.google.com/maps/dir/?api=1&destination=19.076,72.8777',
  );
});
