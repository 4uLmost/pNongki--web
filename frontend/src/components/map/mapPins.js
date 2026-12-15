export const CATEGORY_PIN_CONFIG = {
  nongkrong: {
    key: 'nongkrong',
    label: 'Nongkrong',
    bg: '#242424',
    fg: '#d4e684',
    iconSvg:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>',
  },
  nugas: {
    key: 'nugas',
    label: 'Nugas',
    bg: '#56650f',
    fg: '#ffffff',
    iconSvg:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/></svg>',
  },
  olahraga: {
    key: 'olahraga',
    label: 'Olahraga',
    bg: '#b45309',
    fg: '#ffffff',
    iconSvg:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.4 14.4 9.6 9.6"/><path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z"/></svg>',
  },
  'fasilitas-umum': {
    key: 'fasilitas-umum',
    label: 'Fasilitas Publik',
    bg: '#5f5a7b',
    fg: '#ffffff',
    iconSvg:
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>',
  },
};

export function resolveCategoryPinKey(place) {
  const raw = String(place?.categoryKey || place?.category || '')
    .toLowerCase()
    .trim();
  if (raw.includes('nugas') || raw.includes('kerja') || raw.includes('co-working')) {
    return 'nugas';
  }
  if (raw.includes('olahraga') || raw.includes('sport') || raw.includes('fitness')) {
    return 'olahraga';
  }
  if (raw.includes('fasilitas') || raw.includes('publik') || raw.includes('taman')) {
    return 'fasilitas-umum';
  }
  return 'nongkrong';
}

export function hasValidCoordinates(place) {
  if (!place || place.latitude === null || place.latitude === undefined || place.longitude === null || place.longitude === undefined) {
    return false;
  }
  if (place.latitude === '' || place.longitude === '') return false;
  const lat = Number(place.latitude);
  const lng = Number(place.longitude);
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function createSpotPinHtml({
  categoryKey = 'nongkrong',
  isPartner = false,
  isHighlighted = false,
  isActivePage = true,
} = {}) {
  const config = CATEGORY_PIN_CONFIG[categoryKey] || CATEGORY_PIN_CONFIG.nongkrong;
  const size = isHighlighted ? 38 : isActivePage ? 32 : 28;
  const opacity = isActivePage || isHighlighted ? 1 : 0.8;

  const shadows = ['0 4px 10px rgba(26, 28, 27, 0.28)'];
  if (isPartner) {
    shadows.unshift('0 0 0 3px #d4e684');
  }
  if (isHighlighted) {
    shadows.unshift('0 0 0 3px #181e00');
  }

  const partnerBadgeHtml = isPartner
    ? '<span style="position:absolute;top:-4px;right:-4px;width:14px;height:14px;border-radius:9999px;background:#56650f;border:2px solid #ffffff;display:flex;align-items:center;justify-content:center;color:#ffffff;box-shadow:0 1px 4px rgba(0,0,0,0.25);"><svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span>'
    : '';

  return `<div style="position:relative;width:${size}px;height:${size}px;border-radius:9999px;background:${config.bg};color:${config.fg};border:2.5px solid #ffffff;box-shadow:${shadows.join(', ')};display:flex;align-items:center;justify-content:center;opacity:${opacity};transition:transform 150ms ease;">${config.iconSvg}${partnerBadgeHtml}</div>`;
}

export function createUserPinHtml() {
  return '<div style="width:24px;height:24px;border-radius:9999px;background:rgba(37,99,235,0.22);display:flex;align-items:center;justify-content:center;"><div style="width:14px;height:14px;border-radius:9999px;background:#2563eb;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(37,99,235,0.45);"></div></div>';
}

function quickDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeMapFocusBounds({
  places = [],
  activePageIds = null,
  highlightedPlaceIds = null,
  userLocation = null,
  radiusKm = null,
  viewMode = 'split',
} = {}) {
  const validPlaces = Array.isArray(places) ? places.filter(hasValidCoordinates) : [];
  const hasUser = hasValidCoordinates(userLocation);
  const userLat = hasUser ? Number(userLocation.latitude) : -6.8915;
  const userLng = hasUser ? Number(userLocation.longitude) : 107.6107;

  if (highlightedPlaceIds && highlightedPlaceIds.size > 0 && validPlaces.length > 0) {
    const highlightedSubset = validPlaces.filter((p) =>
      highlightedPlaceIds.has(String(p.id)),
    );
    if (highlightedSubset.length === 1) {
      return {
        mode: 'center',
        center: [
          Number(highlightedSubset[0].latitude),
          Number(highlightedSubset[0].longitude),
        ],
        zoom: 15,
      };
    }
    if (highlightedSubset.length > 1) {
      return {
        mode: 'bounds',
        points: highlightedSubset.map((p) => [Number(p.latitude), Number(p.longitude)]),
      };
    }
  }

  if (typeof radiusKm === 'number' && radiusKm > 0 && radiusKm < 25 && hasUser) {
    return {
      mode: 'radius',
      center: [userLat, userLng],
      radiusMeters: radiusKm * 1000,
      points: validPlaces.map((p) => [Number(p.latitude), Number(p.longitude)]),
    };
  }

  if (validPlaces.length === 0) {
    return {
      mode: 'center',
      center: [userLat, userLng],
      zoom: 13,
    };
  }

  let targetPlaces = validPlaces;
  if (viewMode === 'split' && activePageIds && activePageIds.size > 0) {
    const activeSubset = validPlaces.filter((p) => activePageIds.has(String(p.id)));
    if (activeSubset.length > 0) {
      targetPlaces = activeSubset;
    }
  } else if (validPlaces.length > 1) {
    // Jika spot tersebar lintas kota (> 80 km), fokuskan ke cluster kota terdekat agar zoom awal terbaca.
    const first = validPlaces[0];
    const hasDistantCity = validPlaces.some(
      (p) =>
        quickDistanceKm(
          Number(first.latitude),
          Number(first.longitude),
          Number(p.latitude),
          Number(p.longitude),
        ) > 80,
    );

    if (hasDistantCity && hasUser) {
      const nearbyCluster = validPlaces.filter(
        (p) =>
          quickDistanceKm(userLat, userLng, Number(p.latitude), Number(p.longitude)) <= 40,
      );
      if (nearbyCluster.length > 0) {
        targetPlaces = nearbyCluster;
      } else {
        targetPlaces = [...validPlaces]
          .sort(
            (a, b) =>
              quickDistanceKm(userLat, userLng, Number(a.latitude), Number(a.longitude)) -
              quickDistanceKm(userLat, userLng, Number(b.latitude), Number(b.longitude)),
          )
          .slice(0, 6);
      }
    }
  }

  if (targetPlaces.length === 1) {
    return {
      mode: 'center',
      center: [Number(targetPlaces[0].latitude), Number(targetPlaces[0].longitude)],
      zoom: 15,
    };
  }

  return {
    mode: 'bounds',
    points: targetPlaces.map((p) => [Number(p.latitude), Number(p.longitude)]),
  };
}

export function buildGoogleMapsDirectionsUrl({
  latitude,
  longitude,
  originLatitude = null,
  originLongitude = null,
  travelMode = null,
} = {}) {
  const destLat = Number.isFinite(Number(latitude)) ? Number(latitude) : -6.8915;
  const destLng = Number.isFinite(Number(longitude)) ? Number(longitude) : 107.6107;
  const params = new URLSearchParams({
    api: '1',
    destination: `${destLat},${destLng}`,
  });

  if (
    originLatitude !== null &&
    originLatitude !== undefined &&
    originLongitude !== null &&
    originLongitude !== undefined &&
    Number.isFinite(Number(originLatitude)) &&
    Number.isFinite(Number(originLongitude))
  ) {
    params.set('origin', `${Number(originLatitude)},${Number(originLongitude)}`);
  }

  if (travelMode) {
    params.set('travelmode', String(travelMode));
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function formatPickerCoordinate(value, decimals = 6) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return '';
  }
  const num = Number(value);
  if (!Number.isFinite(num)) return '';
  return num.toFixed(decimals);
}

export function parsePickerCoordinates(lat, lng) {
  if (!hasValidCoordinates({ latitude: lat, longitude: lng })) {
    return null;
  }
  return {
    latitude: Number(lat),
    longitude: Number(lng),
  };
}
