import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORY_PIN_CONFIG,
  resolveCategoryPinKey,
  hasValidCoordinates,
  createSpotPinHtml,
  computeMapFocusBounds,
  buildGoogleMapsDirectionsUrl,
  formatPickerCoordinate,
  parsePickerCoordinates,
} from './mapPins.js';

describe('mapPins utility', () => {
  it('normalizes place category labels and keys to the 4 supported pin buckets', () => {
    assert.equal(resolveCategoryPinKey({ categoryKey: 'nugas' }), 'nugas');
    assert.equal(resolveCategoryPinKey({ category: 'NUGAS & CO-WORKING' }), 'nugas');
    assert.equal(resolveCategoryPinKey({ category: 'OLAHRAGA & AKTIVITAS' }), 'olahraga');
    assert.equal(resolveCategoryPinKey({ category: 'FASILITAS PUBLIK' }), 'fasilitas-umum');
    assert.equal(resolveCategoryPinKey({ category: 'NONGKRONG & CHILL' }), 'nongkrong');
  });

  it('validates numeric geographic coordinates cleanly', () => {
    assert.equal(hasValidCoordinates({ latitude: -6.8915, longitude: 107.6107 }), true);
    assert.equal(hasValidCoordinates({ latitude: '-7.9666', longitude: '112.6326' }), true);
    assert.equal(hasValidCoordinates({ latitude: '', longitude: 107.6 }), false);
    assert.equal(hasValidCoordinates({ latitude: 120, longitude: 107.6 }), false);
    assert.equal(hasValidCoordinates(null), false);
  });

  it('renders distinct category color and verified badge for official partners', () => {
    const partnerHtml = createSpotPinHtml({
      categoryKey: 'nugas',
      isPartner: true,
      isHighlighted: false,
      isActivePage: true,
    });
    assert.ok(partnerHtml.includes(CATEGORY_PIN_CONFIG.nugas.bg));
    assert.ok(partnerHtml.includes('#d4e684'));
    assert.ok(partnerHtml.includes('polyline points="20 6 9 17 4 12"'));

    const standardHtml = createSpotPinHtml({
      categoryKey: 'olahraga',
      isPartner: false,
      isHighlighted: false,
      isActivePage: false,
    });
    assert.ok(standardHtml.includes(CATEGORY_PIN_CONFIG.olahraga.bg));
    assert.ok(!standardHtml.includes('polyline points="20 6 9 17 4 12"'));
  });

  it('focuses on active radius when radius filter is below 25 km', () => {
    const focus = computeMapFocusBounds({
      places: [{ id: '1', latitude: -6.89, longitude: 107.61 }],
      userLocation: { latitude: -6.8915, longitude: 107.6107 },
      radiusKm: 5,
      viewMode: 'split',
    });
    assert.equal(focus.mode, 'radius');
    assert.equal(focus.radiusMeters, 5000);
    assert.deepEqual(focus.center, [-6.8915, 107.6107]);
  });

  it('focuses on active page spots in split mode and city cluster on multi-city full map', () => {
    const spots = [
      { id: 'bdg-1', latitude: -6.89, longitude: 107.61 },
      { id: 'bdg-2', latitude: -6.91, longitude: 107.62 },
      { id: 'mlg-1', latitude: -7.96, longitude: 112.63 },
    ];

    const splitFocus = computeMapFocusBounds({
      places: spots,
      activePageIds: new Set(['bdg-1', 'bdg-2']),
      userLocation: { latitude: -6.8915, longitude: 107.6107 },
      viewMode: 'split',
    });
    assert.equal(splitFocus.mode, 'bounds');
    assert.equal(splitFocus.points.length, 2);

    const mapFocus = computeMapFocusBounds({
      places: spots,
      userLocation: { latitude: -6.8915, longitude: 107.6107 },
      viewMode: 'map',
    });
    assert.equal(mapFocus.mode, 'bounds');
    assert.equal(mapFocus.points.length, 2);
  });

  it('falls back to user center when no spots match filters', () => {
    const emptyFocus = computeMapFocusBounds({
      places: [],
      userLocation: { latitude: -7.95, longitude: 112.61 },
      viewMode: 'map',
    });
    assert.equal(emptyFocus.mode, 'center');
    assert.deepEqual(emptyFocus.center, [-7.95, 112.61]);
  });

  it('prioritizes highlighted AI recommendation pins when highlightedPlaceIds is active', () => {
    const spots = [
      { id: '1', latitude: -6.89, longitude: 107.61 },
      { id: '2', latitude: -6.91, longitude: 107.62 },
      { id: '3', latitude: -7.96, longitude: 112.63 },
    ];
    const focus = computeMapFocusBounds({
      places: spots,
      highlightedPlaceIds: new Set(['3']),
      userLocation: { latitude: -6.8915, longitude: 107.6107 },
      viewMode: 'split',
    });
    assert.equal(focus.mode, 'center');
    assert.deepEqual(focus.center, [-7.96, 112.63]);
  });

  it('builds valid Google Maps directions URLs with optional origin and travel mode', () => {
    const basic = buildGoogleMapsDirectionsUrl({
      latitude: -6.885,
      longitude: 107.614,
    });
    assert.ok(basic.startsWith('https://www.google.com/maps/dir/?'));
    assert.ok(basic.includes('destination=-6.885%2C107.614'));
    assert.ok(!basic.includes('origin='));

    const withOrigin = buildGoogleMapsDirectionsUrl({
      latitude: -6.885,
      longitude: 107.614,
      originLatitude: -6.8915,
      originLongitude: 107.6107,
      travelMode: 'transit',
    });
    assert.ok(withOrigin.includes('origin=-6.8915%2C107.6107'));
    assert.ok(withOrigin.includes('travelmode=transit'));
  });

  it('formats and parses map picker coordinates safely', () => {
    assert.equal(formatPickerCoordinate(-6.8918234), '-6.891823');
    assert.equal(formatPickerCoordinate('107.61194'), '107.611940');
    assert.equal(formatPickerCoordinate(''), '');
    assert.equal(formatPickerCoordinate(null), '');

    assert.deepEqual(parsePickerCoordinates('-6.891823', '107.611940'), {
      latitude: -6.891823,
      longitude: 107.61194,
    });
    assert.equal(parsePickerCoordinates('', '107.61194'), null);
    assert.equal(parsePickerCoordinates(95, 107.6), null);
  });
});
