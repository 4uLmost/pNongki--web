export const isPlaceNew = (place) => {
  if (!place) return false;
  if (place.is_new || place.isNew || place.isNewAdded) return true;
  if (place.status === 'pending') return true;
  if (place.created_at) {
    const createdTime = new Date(place.created_at).getTime();
    if (!isNaN(createdTime)) {
      const fourteenDaysAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
      return createdTime >= fourteenDaysAgo;
    }
  }
  return false;
};

export const isPlaceTrending = (place) => {
  if (!place) return false;
  if (place.is_trending || place.isTrending) return true;
  const rating = Number(place.rating || 0);
  const reviews = Number(place.reviewCount || place.reviewsCount || place.review_count || 0);
  return (rating >= 4.7 && reviews >= 80) || (rating >= 4.8 && reviews >= 50);
};

export const isPlacePartner = (place) => {
  if (!place) return false;
  return Boolean(
    place.is_partner ||
    place.isPartner ||
    place.partnership_status === 'approved' ||
    place.partnership_status === 'active' ||
    place.booking_url
  );
};

export const EXPLORE_STATE_KEY = 'pnongki_explore_state';
export const RECENT_PLACES_KEY = 'pnongki_recent_places_v1';

export const SORT_OPTIONS = [
  { id: 'distance', label: 'Terdekat' },
  { id: 'rating', label: 'Rating Tertinggi' },
  { id: 'newest', label: 'Terbaru' },
  { id: 'popular', label: 'Terpopuler' },
];

export const getSavedExploreState = () => {
  try {
    const raw = sessionStorage.getItem(EXPLORE_STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const getRecentPlaces = () => {
  try {
    const raw = localStorage.getItem(RECENT_PLACES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.id) : [];
  } catch {
    return [];
  }
};

export const recordRecentPlace = (place) => {
  if (!place || !place.id) return [];
  try {
    const compact = {
      id: String(place.id),
      name: place.name || 'Spot Nongki',
      category: place.category || 'NONGKRONG & CHILL',
      city: place.city || 'Bandung',
      address: place.address || '',
      cover_image_url: place.cover_image_url || place.imageUrl || '',
      imageUrl: place.imageUrl || place.cover_image_url || '',
      rating: Number(place.rating) || 0,
      distanceKm:
        typeof place.distanceKm === 'number' && Number.isFinite(place.distanceKm)
          ? place.distanceKm
          : null,
      price: place.price || place.priceRange || '',
      is_partner: Boolean(place.is_partner || place.isPartner),
    };
    const existing = getRecentPlaces().filter((item) => String(item.id) !== compact.id);
    const next = [compact, ...existing].slice(0, 6);
    localStorage.setItem(RECENT_PLACES_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
};

export const clearRecentPlaces = () => {
  try {
    localStorage.removeItem(RECENT_PLACES_KEY);
  } catch {}
};

