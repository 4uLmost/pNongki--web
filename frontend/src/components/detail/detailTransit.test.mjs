import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getTransitGuide } from './detailData.js';

describe('getTransitGuide (Option A corridor & stop matching)', () => {
  it('returns walk_only when user is already within 450 meters of the spot', () => {
    const res = getTransitGuide(
      { name: 'Kopi Sahabat Kampus Ganesha', latitude: -6.8905, longitude: 107.6105 },
      { label: 'Kampus ITB & Dago, Bandung', latitude: -6.8915, longitude: 107.6107 },
    );
    assert.equal(res.status, 'walk_only');
    assert.equal(res.angkot, null);
    assert.equal(res.bus, null);
    assert.ok(res.walkMeters < 450);
  });

  it('finds a direct bus and angkot route inside the same corridor (ITB -> Braga)', () => {
    const res = getTransitGuide(
      { name: 'Kopi Toko Djawa Heritage Braga', latitude: -6.917, longitude: 107.609 },
      { label: 'Kampus ITB & Dago, Bandung', latitude: -6.8915, longitude: 107.6107 },
    );
    assert.equal(res.status, 'available');
    assert.ok(res.bus);
    assert.equal(res.bus.isTransfer, false);
    assert.ok(res.angkot);
    assert.equal(res.angkot.isTransfer, false);
    assert.ok(res.angkot.legs[0].fromStop.includes('ITB'));
  });

  it('finds a 1x transfer bus route across connected corridors (Cimahi -> ITB)', () => {
    const res = getTransitGuide(
      { name: 'Kopi Sahabat Kampus Ganesha', latitude: -6.8905, longitude: 107.6105 },
      { label: 'Kota Cimahi', latitude: -6.8841, longitude: 107.5413 },
    );
    assert.equal(res.status, 'available');
    assert.ok(res.bus);
    assert.equal(res.bus.isTransfer, true);
    assert.equal(res.bus.legs.length, 2);
  });

  it('returns no_route when user is outside urban transit range (> 35 km)', () => {
    const res = getTransitGuide(
      { name: 'Kopi Toko Djawa Heritage Braga', latitude: -6.917, longitude: 107.609 },
      { label: 'Jakarta Pusat', latitude: -6.1754, longitude: 106.8272 },
    );
    assert.equal(res.status, 'no_route');
    assert.equal(res.angkot, null);
    assert.equal(res.bus, null);
  });

  it('returns no_route when destination area is beyond corridor walk radius (Tahura Dago Pakar)', () => {
    const res = getTransitGuide(
      { name: 'Taman Hutan Raya Ir. H. Djuanda', latitude: -6.858, longitude: 107.631 },
      { label: 'Braga & Merdeka, Bandung', latitude: -6.917, longitude: 107.6095 },
    );
    assert.equal(res.status, 'no_route');
    assert.ok(res.reason.includes('halte atau jalur angkutan terdekat'));
  });

  it('returns unavailable when place coordinates are invalid', () => {
    const res = getTransitGuide(
      { name: 'Spot Tanpa Koordinat', latitude: null, longitude: null },
      { label: 'Bandung', latitude: -6.8915, longitude: 107.6107 },
    );
    assert.equal(res.status, 'unavailable');
  });
});
