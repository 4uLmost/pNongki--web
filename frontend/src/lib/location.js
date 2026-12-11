export const LOCATION_STORAGE_KEY = 'pnongki_user_location';

export const DEFAULT_USER_LOCATION = {
  label: 'Kampus ITB & Dago, Bandung',
  latitude: -6.8915,
  longitude: 107.6107,
  source: 'default',
  accuracyMeters: null,
};

export const PRESET_LOCATIONS = [
  {
    id: 'itb-dago',
    label: 'Kampus ITB & Dago, Bandung',
    region: 'Bandung Utara',
    latitude: -6.8915,
    longitude: 107.6107,
  },
  {
    id: 'dipatiukur',
    label: 'Dipatiukur & UNPAD, Bandung',
    region: 'Bandung Tengah',
    latitude: -6.8926,
    longitude: 107.6174,
  },
  {
    id: 'riau-citarum',
    label: 'Riau, Progo & Gedung Sate, Bandung',
    region: 'Bandung Tengah',
    latitude: -6.9055,
    longitude: 107.6188,
  },
  {
    id: 'braga-merdeka',
    label: 'Braga & Merdeka, Bandung',
    region: 'Bandung Pusat',
    latitude: -6.917,
    longitude: 107.6095,
  },
  {
    id: 'laswi-batununggal',
    label: 'Laswi & Batununggal, Bandung',
    region: 'Bandung Timur',
    latitude: -6.9172,
    longitude: 107.6291,
  },
  {
    id: 'sukajadi-setiabudi',
    label: 'Sukajadi & Setiabudi, Bandung',
    region: 'Bandung Barat',
    latitude: -6.8789,
    longitude: 107.5982,
  },
  {
    id: 'dago-atas',
    label: 'Dago Atas & Ciburial, Bandung',
    region: 'Bandung Utara',
    latitude: -6.862,
    longitude: 107.632,
  },
  {
    id: 'buahbatu',
    label: 'Buahbatu, Bandung',
    region: 'Bandung Selatan',
    latitude: -6.9452,
    longitude: 107.6385,
  },
  {
    id: 'bojongsoang-telkom',
    label: 'Bojongsoang & Telkom University',
    region: 'Kab. Bandung',
    latitude: -6.9745,
    longitude: 107.6322,
  },
  {
    id: 'cimahi',
    label: 'Kota Cimahi',
    region: 'Cimahi',
    latitude: -6.8841,
    longitude: 107.5413,
  },
  {
    id: 'lowokwaru-malang',
    label: 'Lowokwaru & Kampus UB, Malang',
    region: 'Malang',
    latitude: -7.942,
    longitude: 112.618,
  },
  {
    id: 'ijen-klojen-malang',
    label: 'Jl. Ijen & Klojen, Malang',
    region: 'Malang',
    latitude: -7.971,
    longitude: 112.623,
  },
  {
    id: 'veteran-malang',
    label: 'Veteran & Dinoyo, Malang',
    region: 'Malang',
    latitude: -7.955,
    longitude: 112.615,
  },
];

export function isValidCoordinates(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function calculateHaversineKm(lat1, lng1, lat2, lng2) {
  if (!isValidCoordinates(lat1, lng1) || !isValidCoordinates(lat2, lng2)) {
    return 0;
  }
  const earthRadiusKm = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((earthRadiusKm * c).toFixed(2));
}

export function formatCoordinatesLabel(latitude, longitude) {
  if (!isValidCoordinates(latitude, longitude)) {
    return `${DEFAULT_USER_LOCATION.latitude.toFixed(4)}, ${DEFAULT_USER_LOCATION.longitude.toFixed(4)}`;
  }
  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

export function findNearestPresetLocation(latitude, longitude, maxKm = 5) {
  if (!isValidCoordinates(latitude, longitude)) return null;
  let nearest = null;
  let bestDistance = Infinity;
  for (const preset of PRESET_LOCATIONS) {
    const distance = calculateHaversineKm(
      latitude,
      longitude,
      preset.latitude,
      preset.longitude,
    );
    if (distance <= maxKm && distance < bestDistance) {
      bestDistance = distance;
      nearest = preset;
    }
  }
  return nearest;
}

export function buildLocationFromCoords(
  latitude,
  longitude,
  source = 'gps',
  accuracyMeters = null,
) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!isValidCoordinates(lat, lng)) {
    return { ...DEFAULT_USER_LOCATION };
  }

  const nearest = findNearestPresetLocation(lat, lng, 5);
  const coordsText = formatCoordinatesLabel(lat, lng);
  let label;
  if (nearest) {
    label =
      source === 'gps'
        ? `Sekitar ${nearest.label} (GPS)`
        : `Titik Peta: ${nearest.label}`;
  } else {
    label =
      source === 'gps'
        ? `Lokasi GPS (${coordsText})`
        : `Titik Peta (${coordsText})`;
  }

  return {
    label,
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lng.toFixed(6)),
    source,
    accuracyMeters:
      typeof accuracyMeters === 'number' && Number.isFinite(accuracyMeters)
        ? Math.round(accuracyMeters)
        : null,
  };
}

export function loadStoredUserLocation() {
  try {
    const raw = localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_USER_LOCATION };
    const parsed = JSON.parse(raw);
    const lat = Number(parsed?.latitude);
    const lng = Number(parsed?.longitude);
    if (!isValidCoordinates(lat, lng) || !parsed?.label) {
      return { ...DEFAULT_USER_LOCATION };
    }
    return {
      label: String(parsed.label),
      latitude: lat,
      longitude: lng,
      source: parsed.source || 'area',
      accuracyMeters:
        typeof parsed.accuracyMeters === 'number' ? parsed.accuracyMeters : null,
    };
  } catch {
    return { ...DEFAULT_USER_LOCATION };
  }
}

export function saveStoredUserLocation(nextLocation) {
  const normalized =
    nextLocation &&
    isValidCoordinates(Number(nextLocation.latitude), Number(nextLocation.longitude))
      ? {
          label: String(nextLocation.label || DEFAULT_USER_LOCATION.label),
          latitude: Number(nextLocation.latitude),
          longitude: Number(nextLocation.longitude),
          source: nextLocation.source || 'area',
          accuracyMeters:
            typeof nextLocation.accuracyMeters === 'number'
              ? nextLocation.accuracyMeters
              : null,
        }
      : { ...DEFAULT_USER_LOCATION };

  try {
    localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(normalized));
  } catch {}

  return normalized;
}
