/**
 * pNongki! Centralized API Client
 * Mengarahkan seluruh permintaan data frontend ke backend NestJS API via fetch.
 * Arsitektur Single Point of Entry: Client -> Backend NestJS -> Database PostgreSQL (Prisma ORM).
 */

const API_BASE_URL = (
  import.meta.env?.VITE_BACKEND_API_URL || 'http://localhost:3000/api'
)
  .trim()
  .replace(/\/+$/, '');

export const MAX_IMAGE_UPLOAD_BYTES = 2 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_IMAGE_EXTENSION_PATTERN = /\.(jpe?g|png|webp)$/i;

const ACCESS_TOKEN_KEY = 'pnongki_access_token';
const REFRESH_TOKEN_KEY = 'pnongki_refresh_token';
const AUTH_USER_KEY = 'pnongki_auth_user';
const AUTH_PUBLIC_ENDPOINTS = new Set(['/auth/login', '/auth/register', '/auth/refresh', '/auth/reset-password']);

const authListeners = new Set();
let activeRefreshPromise = null;

function readStorageItem(key) {
  try {
    return localStorage.getItem(key) ?? sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function resolveTargetStorage(rememberMe) {
  if (rememberMe === false) return sessionStorage;
  if (rememberMe === true) return localStorage;
  try {
    if (sessionStorage.getItem(REFRESH_TOKEN_KEY) || sessionStorage.getItem(ACCESS_TOKEN_KEY)) {
      return sessionStorage;
    }
  } catch {}
  return localStorage;
}

export function normalizeAuthUser(rawUser) {
  if (!rawUser || rawUser.isDemo) return null;
  const fullName = rawUser.fullName || rawUser.full_name || rawUser.name || '';
  const roleCode = String(rawUser.roleCode || rawUser.role || 'USER').toUpperCase();
  const role = roleCode.toLowerCase();
  const phoneNumber = rawUser.phoneNumber ?? rawUser.phone ?? '';
  const avatarUrl = rawUser.avatarUrl ?? rawUser.avatar_url ?? null;

  return {
    id: rawUser.id,
    email: rawUser.email,
    name: fullName,
    full_name: fullName,
    fullName,
    role,
    roleCode,
    campus: rawUser.campus || '',
    phone: phoneNumber,
    phoneNumber,
    avatar_url: avatarUrl,
    avatarUrl,
    xpPoints: Number(rawUser.xpPoints ?? 0),
    pointsBalance: Number(rawUser.pointsBalance ?? 0),
    badgeId: rawUser.badgeId || rawUser.badge?.id || null,
    badge: rawUser.badge || null,
    isActive: rawUser.isActive ?? true,
    createdAt: rawUser.createdAt || null,
  };
}

export function getStoredAccessToken() {
  return readStorageItem(ACCESS_TOKEN_KEY);
}

export function getStoredRefreshToken() {
  return readStorageItem(REFRESH_TOKEN_KEY);
}

export function getStoredAuthUser() {
  const hasToken = Boolean(getStoredAccessToken() || getStoredRefreshToken());
  const raw = readStorageItem(AUTH_USER_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!hasToken || parsed?.isDemo) {
      clearAuthSession();
      return null;
    }
    return normalizeAuthUser(parsed);
  } catch {
    clearAuthSession();
    return null;
  }
}

function notifyAuthListeners(user) {
  for (const listener of authListeners) {
    try {
      listener(user);
    } catch {}
  }
}

export function subscribeAuthChange(listener) {
  authListeners.add(listener);
  return () => authListeners.delete(listener);
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(AUTH_USER_KEY);
  } catch {}
}

export function saveAuthSession({ accessToken, refreshToken, user, rememberMe } = {}) {
  const targetStorage = resolveTargetStorage(rememberMe);
  const otherStorage = targetStorage === localStorage ? sessionStorage : localStorage;
  const normalizedUser = normalizeAuthUser(user);

  try {
    otherStorage.removeItem(ACCESS_TOKEN_KEY);
    otherStorage.removeItem(REFRESH_TOKEN_KEY);
    otherStorage.removeItem(AUTH_USER_KEY);

    if (accessToken) targetStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) targetStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    if (normalizedUser) targetStorage.setItem(AUTH_USER_KEY, JSON.stringify(normalizedUser));
  } catch {}

  return normalizedUser;
}

export function updateStoredAuthUser(user) {
  const normalizedUser = normalizeAuthUser(user);
  if (!normalizedUser) return null;
  const targetStorage = resolveTargetStorage(undefined);
  try {
    targetStorage.setItem(AUTH_USER_KEY, JSON.stringify(normalizedUser));
  } catch {}
  return normalizedUser;
}

function extractErrorMessage(errorData, fallbackMessage) {
  if (!errorData || !errorData.message) return fallbackMessage;
  if (Array.isArray(errorData.message)) {
    return errorData.message.filter(Boolean).join(', ') || fallbackMessage;
  }
  return String(errorData.message);
}

async function refreshAccessToken() {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) {
    clearAuthSession();
    notifyAuthListeners(null);
    throw new Error('Sesi Anda telah berakhir. Silakan masuk kembali.');
  }

  activeRefreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        clearAuthSession();
        notifyAuthListeners(null);
        throw new Error('Sesi Anda telah berakhir. Silakan masuk kembali.');
      }

      const data = await response.json();
      const normalizedUser = saveAuthSession({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
      });
      notifyAuthListeners(normalizedUser);
      return data.accessToken;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

export function validateImageFile(file) {
  if (!file) {
    throw new Error('Berkas gambar wajib dipilih.');
  }

  const mimeType = String(file.type || '').trim().toLowerCase();
  const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
  const fileName = String(file.name || '').trim();
  const hasAllowedMime = ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime);
  const hasAllowedExt = ALLOWED_IMAGE_EXTENSION_PATTERN.test(fileName);

  if (!hasAllowedMime && !hasAllowedExt) {
    throw new Error('Format berkas tidak valid. Gunakan gambar JPG, JPEG, PNG, atau WEBP.');
  }
  if (hasAllowedExt && normalizedMime && !hasAllowedMime) {
    throw new Error('Format berkas tidak valid. Gunakan gambar JPG, JPEG, PNG, atau WEBP.');
  }
  if (typeof file.size !== 'number' || file.size <= 0) {
    throw new Error('Berkas gambar kosong atau tidak dapat dibaca.');
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Ukuran berkas maksimal 2 MB.');
  }

  return file;
}

async function request(endpoint, options = {}) {
  const { skipAuth = false, _retry = false, timeout = 7000, headers: customHeaders = {}, ...fetchOptions } = options;
  const url = `${API_BASE_URL}${endpoint}`;
  const controller = new AbortController();
  let timedOut = false;
  const externalSignal = fetchOptions.signal;
  const handleExternalAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', handleExternalAbort, { once: true });
    }
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeout);

  const isFormData = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;
  const accessToken = skipAuth ? null : getStoredAccessToken();
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...customHeaders,
  };

  const config = {
    ...fetchOptions,
    signal: controller.signal,
    headers,
  };

  try {
    const response = await fetch(url, config);
    clearTimeout(timeoutId);
    if (externalSignal) externalSignal.removeEventListener('abort', handleExternalAbort);

    if (
      response.status === 401 &&
      !skipAuth &&
      !_retry &&
      !AUTH_PUBLIC_ENDPOINTS.has(endpoint) &&
      getStoredRefreshToken()
    ) {
      const nextAccessToken = await refreshAccessToken();
      return request(endpoint, {
        ...options,
        _retry: true,
        headers: {
          ...customHeaders,
          Authorization: `Bearer ${nextAccessToken}`,
        },
      });
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const error = new Error(
        extractErrorMessage(errorData, 'Permintaan tidak dapat diproses. Silakan coba lagi.'),
      );
      error.status = response.status;
      error.data = errorData;
      throw error;
    }

    return await response.json();
  } catch (err) {
    clearTimeout(timeoutId);
    if (externalSignal) externalSignal.removeEventListener('abort', handleExternalAbort);
    if (err.name === 'AbortError') {
      if (externalSignal?.aborted && !timedOut) {
        throw err;
      }
      throw new Error('Koneksi memakan waktu terlalu lama. Silakan coba lagi.');
    }
    if (err.message && err.message.includes('Failed to fetch')) {
      throw new Error('Tidak dapat terhubung saat ini. Periksa koneksi internet Anda dan coba lagi.');
    }
    throw err;
  }
}

function mapDbPlaceToUi(item) {
  if (!item) return null;
  const details = item.detail || (Array.isArray(item.place_details) ? item.place_details[0] : item.place_details);
  const img =
    item.coverImageUrl ||
    item.cover_image_url ||
    item.imageUrl ||
    'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80';

  const resolveCategoryKey = (raw) => {
    const clean = String(raw || 'nongkrong').toLowerCase();
    if (clean.includes('nugas')) return 'nugas';
    if (clean.includes('olahraga')) return 'olahraga';
    if (clean.includes('fasilitas') || clean.includes('publik')) return 'fasilitas-umum';
    return 'nongkrong';
  };
  const mapCategoryKeyToLabel = (key) => {
    if (key === 'nugas') return 'NUGAS & CO-WORKING';
    if (key === 'olahraga') return 'OLAHRAGA & AKTIVITAS';
    if (key === 'fasilitas-umum') return 'FASILITAS PUBLIK';
    return 'NONGKRONG & CHILL';
  };

  const rawCategories =
    Array.isArray(item.categories) && item.categories.length > 0
      ? item.categories
      : [item.category || 'nongkrong'];
  const categoryKeys = [];
  for (const rawCat of rawCategories) {
    if (!rawCat) continue;
    const key = resolveCategoryKey(rawCat);
    if (!categoryKeys.includes(key)) {
      categoryKeys.push(key);
    }
  }
  if (categoryKeys.length === 0) {
    categoryKeys.push('nongkrong');
  }
  const categoryKey = categoryKeys[0];
  const categoryLabel = mapCategoryKeyToLabel(categoryKey);
  const categoryLabels = categoryKeys.map(mapCategoryKeyToLabel);

  const facilitiesList =
    Array.isArray(details?.facilities) && details.facilities.length > 0
      ? details.facilities
      : Array.isArray(item.facilities) && item.facilities.length > 0
      ? item.facilities
      : [];

  const badgesList =
    Array.isArray(item.badges) && item.badges.length > 0
      ? item.badges
      : facilitiesList.slice(0, 3);

  const numericDistance =
    item.distanceKm !== undefined && item.distanceKm !== null && Number.isFinite(Number(item.distanceKm))
      ? Number(item.distanceKm)
      : null;

  const cityLabel = item.city || item.address || 'Bandung';
  const locString =
    numericDistance !== null
      ? `${numericDistance.toFixed(1)} km dari Anda • ${cityLabel}`
      : cityLabel;

  const openStatusText = item.openStatus || item.open_status || '';
  const priceText = item.priceRange || item.price_range || item.price || '';
  const partnershipStatus = String(
    item.partnershipStatus || item.partnership_status || 'none',
  ).toLowerCase();
  const status = String(item.status || 'approved').toLowerCase();
  const isPartner =
    Boolean(item.isPartner ?? item.is_partner) && partnershipStatus === 'approved';
  const reviewCount = Number(item.reviewCount ?? item.review_count ?? 0);
  const recommendedMenu =
    details?.recommendedMenu ||
    details?.recommended_menu ||
    item.recommendedMenu ||
    item.recommended_menu ||
    '';
  const bookingUrl = details?.bookingUrl ?? details?.booking_url ?? item.bookingUrl ?? item.booking_url ?? null;
  const openingHours = details?.openingHours ?? details?.opening_hours ?? item.openingHours ?? item.opening_hours ?? null;
  const menuImages = Array.isArray(details?.menuImages)
    ? details.menuImages
    : Array.isArray(details?.menu_images)
    ? details.menu_images
    : Array.isArray(item.menuImages)
    ? item.menuImages
    : Array.isArray(item.menu_images)
    ? item.menu_images
    : [];
  const venuePhotos = Array.isArray(details?.venuePhotos)
    ? details.venuePhotos
    : Array.isArray(details?.venue_photos)
    ? details.venue_photos
    : Array.isArray(item.venuePhotos)
    ? item.venuePhotos
    : Array.isArray(item.venue_photos)
    ? item.venue_photos
    : [];
  const contactPhone = details?.contactPhone ?? details?.contact_phone ?? item.contactPhone ?? item.contact_phone ?? null;

  return {
    id: String(item.id || `place-${Date.now()}`),
    name: item.name || 'Spot Nongki',
    shortName: item.shortName || item.name || 'Spot Nongki',
    category: categoryLabel,
    categoryKey: categoryKey,
    categories: categoryKeys,
    categoryKeys: categoryKeys,
    categoryLabels: categoryLabels,
    location: locString,
    city: item.city || 'Bandung',
    address: item.address || '',
    latitude: Number(item.latitude) || -6.8915,
    longitude: Number(item.longitude) || 107.6107,
    cover_image_url: img,
    image: img,
    imageUrl: img,
    rating: Number(item.rating) || 0,
    reviewCount,
    reviewsCount: reviewCount,
    price: priceText,
    priceRange: priceText,
    openStatus: openStatusText,
    openingHours: openStatusText,
    isOpenNow: item.isOpenNow !== undefined ? Boolean(item.isOpenNow) : true,
    is24Hours:
      item.is24Hours !== undefined
        ? Boolean(item.is24Hours)
        : openStatusText.toLowerCase().includes('24 jam'),
    distanceKm: numericDistance,
    badges: badgesList,
    facilities: facilitiesList,
    featureBadges: facilitiesList.slice(0, 2).map((fac) => ({
      icon: 'check_circle',
      text: fac,
      isPrimary: true,
    })),
    capacityInfo: { label: 'Kapasitas', value: 'Tempat Tersedia', isHighlight: true },
    recommendedMenu,
    booking_url: bookingUrl,
    is_partner: isPartner,
    partnership_status: partnershipStatus,
    added_by: item.addedById || item.added_by || item.ownerId || item.owner_id || null,
    owner_id: item.ownerId || item.owner_id || item.addedById || item.added_by || null,
    addedByName: item.addedByName || null,
    addedByEmail: item.addedByEmail || null,
    ownerName: item.ownerName || null,
    ownerEmail: item.ownerEmail || null,
    latestClaim: item.latestClaim || null,
    description: details?.description || item.description || '',
    opening_hours: openingHours,
    menus: Array.isArray(details?.menus) ? details.menus : Array.isArray(item.menus) ? item.menus : [],
    menu_images: menuImages,
    venue_photos: venuePhotos,
    contact_phone: contactPhone,
    instagram: details?.instagram || item.instagram || null,
    status,
    created_at: item.createdAt || item.created_at || null,
  };
}

function normalizePlaceCategoryPayload(rawCat) {
  const clean = String(rawCat || 'nongkrong')
    .toUpperCase()
    .trim()
    .replace(/-/g, '_');
  if (clean.includes('FASILITAS') || clean.includes('PUBLIK') || clean.includes('TAMAN')) {
    return 'FASILITAS_PUBLIK';
  }
  if (clean.includes('NUGAS') || clean.includes('KERJA') || clean.includes('COWORKING')) {
    return 'NUGAS';
  }
  if (clean.includes('OLAHRAGA') || clean.includes('SPORT') || clean.includes('FITNESS')) {
    return 'OLAHRAGA';
  }
  return 'NONGKRONG';
}

function toStringUrlArray(list) {
  return Array.isArray(list)
    ? list
        .map((entry) =>
          typeof entry === 'string'
            ? entry.trim()
            : entry?.url || entry?.image || '',
        )
        .filter(Boolean)
    : [];
}

function sanitizeMenuItemsForApi(menus) {
  return Array.isArray(menus)
    ? menus
        .filter((item) => item && String(item.name || '').trim() !== '')
        .map((item, idx) => {
          const isRecommended = Boolean(
            item.isRecommended || item.tag === 'Rekomendasi',
          );
          const itemPayload = {
            id: String(item.id || `menu-${Date.now()}-${idx + 1}`).trim(),
            name: String(item.name || '').trim(),
            price: String(item.price || 'Rp 0').trim() || 'Rp 0',
            category: String(item.category || 'kopi').trim() || 'kopi',
            image: String(item.image || '').trim(),
            desc: String(item.desc || '').trim(),
            isRecommended,
          };
          if (isRecommended) {
            itemPayload.tag = String(item.tag || 'Rekomendasi').trim() || 'Rekomendasi';
            itemPayload.tagType = item.tagType || 'primary';
          }
          return itemPayload;
        })
    : [];
}

function mapReservationToUi(row) {
  if (!row) return null;
  const statusUpper = String(row.status || 'CONFIRMED').toUpperCase();
  const reservationDate = row.reservationDate || row.date || '';
  const reservationTime = row.reservationTime || row.time || '';
  return {
    id: String(row.id),
    bookingCode: row.bookingCode || `PNK-${String(row.id).replace(/-/g, '').slice(0, 6).toUpperCase()}`,
    placeId: row.placeId || null,
    userId: row.userId || null,
    guestName: row.guestName || 'Tamu',
    campus: row.campus || 'Pengguna',
    phone: row.phone || '',
    reservationDate,
    date: reservationDate,
    reservationTime,
    time: reservationTime,
    guestsCount: Number(row.guestsCount) || 1,
    needs: row.needs || '',
    status: statusUpper,
    createdAt: row.createdAt || null,
    updatedAt: row.updatedAt || null,
  };
}

function mapPromotionToUi(row) {
  if (!row) return null;
  return {
    id: String(row.id),
    placeId: row.placeId || null,
    ownerId: row.ownerId || null,
    placeName: row.placeName || '',
    placeSlug: row.placeSlug || null,
    placeCity: row.placeCity || null,
    ownerName: row.ownerName || null,
    ownerEmail: row.ownerEmail || null,
    title: row.title || '',
    subtitle: row.subtitle || '',
    bannerUrl: row.bannerUrl || '',
    targetUrl: row.targetUrl || '',
    startDate: row.startDate || null,
    endDate: row.endDate || null,
    isFallback: Boolean(row.isFallback),
    status: String(row.status || 'PENDING').toUpperCase(),
    adminNotes: row.adminNotes || '',
    createdAt: row.createdAt || null,
    updatedAt: row.updatedAt || null,
  };
}

export const api = {
  async checkHealth() {
    try {
      return await request('/health', { skipAuth: true });
    } catch {
      return { connected: false, status: 'offline' };
    }
  },

  async register({ email, password, fullName, campus, phoneNumber }) {
    return await request('/auth/register', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({
        email,
        password,
        fullName,
        ...(campus ? { campus } : {}),
        ...(phoneNumber ? { phoneNumber } : {}),
      }),
    });
  },

  async login({ email, password }) {
    return await request('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    });
  },

  async refreshSession(refreshToken) {
    return await request('/auth/refresh', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ refreshToken }),
    });
  },

  async logout() {
    return await request('/auth/logout', {
      method: 'POST',
    });
  },

  async resetPassword({ email, newPassword, confirmPassword }) {
    return await request('/auth/reset-password', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, newPassword, confirmPassword }),
    });
  },

  async getMe() {
    return await request('/auth/me');
  },

  async uploadImage(file, { folder = 'general', timeout = 20000, signal } = {}) {
    validateImageFile(file);
    const formData = new FormData();
    formData.append('file', file);

    const params = new URLSearchParams();
    if (folder) params.append('folder', folder);
    const qs = params.toString() ? `?${params.toString()}` : '';

    return await request(`/upload${qs}`, {
      method: 'POST',
      body: formData,
      timeout,
      ...(signal ? { signal } : {}),
    });
  },

  async uploadImages(files, options = {}) {
    const fileList = Array.from(files || []).filter(Boolean);
    if (fileList.length === 0) return [];
    return await Promise.all(fileList.map((file) => this.uploadImage(file, options)));
  },

  async getPlacesCatalog({
    page = 1,
    limit = 12,
    query = '',
    category = 'all',
    facilities = [],
    minRating,
    openNow,
    open24Hours,
    lat,
    lng,
    radiusKm,
    city,
    sort = 'distance',
    signal,
  } = {}) {
    const params = new URLSearchParams();
    if (page) params.append('page', String(page));
    if (limit) params.append('limit', String(limit));
    if (query && String(query).trim()) params.append('query', String(query).trim());
    if (category && category !== 'all') params.append('category', category);
    if (Array.isArray(facilities) && facilities.length > 0) {
      params.append('facilities', facilities.join(','));
    }
    if (minRating !== undefined && minRating !== null && minRating !== 'all') {
      params.append('minRating', String(minRating));
    }
    if (typeof openNow === 'boolean') params.append('openNow', String(openNow));
    if (typeof open24Hours === 'boolean') params.append('open24Hours', String(open24Hours));
    if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
      params.append('lat', String(lat));
      params.append('lng', String(lng));
    }
    if (typeof radiusKm === 'number' && Number.isFinite(radiusKm)) {
      params.append('radiusKm', String(radiusKm));
    }
    if (city && String(city).trim()) params.append('city', String(city).trim());
    if (sort && sort !== 'default') params.append('sort', sort);

    const qs = params.toString() ? `?${params.toString()}` : '';
    const response = await request(`/places${qs}`, {
      skipAuth: true,
      ...(signal ? { signal } : {}),
    });

    if (Array.isArray(response)) {
      const mapped = response.map(mapDbPlaceToUi).filter(Boolean);
      return {
        data: mapped,
        meta: {
          page: 1,
          limit: mapped.length || limit,
          total: mapped.length,
          totalPages: mapped.length > 0 ? 1 : 0,
          hasNextPage: false,
          hasPrevPage: false,
          origin: null,
        },
      };
    }

    const rawItems = Array.isArray(response?.data) ? response.data : [];
    const mapped = rawItems.map(mapDbPlaceToUi).filter(Boolean);
    return {
      data: mapped,
      meta: response?.meta || {
        page,
        limit,
        total: mapped.length,
        totalPages: mapped.length > 0 ? 1 : 0,
        hasNextPage: false,
        hasPrevPage: false,
        origin: null,
      },
    };
  },

  async getPlaces(options = {}) {
    const result = await this.getPlacesCatalog({ limit: 50, ...options });
    return result.data;
  },

  async recommendPlacesWithAi({ prompt, city, latitude, longitude, signal } = {}) {
    const payload = { prompt };
    if (city) payload.city = city;
    if (latitude !== undefined && latitude !== null && longitude !== undefined && longitude !== null) {
      payload.latitude = Number(latitude);
      payload.longitude = Number(longitude);
    }

    const response = await request('/ai/recommend', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal,
      timeoutMs: 20000,
    });

    const rawList = Array.isArray(response?.recommendations) ? response.recommendations : [];
    const recommendations = rawList
      .map((entry) => {
        const mappedPlace = mapDbPlaceToUi(entry?.place);
        if (!mappedPlace) return null;
        return {
          placeId: String(entry.placeId || mappedPlace.id),
          matchScore: Number(entry.matchScore) || 0,
          reason: entry.reason || '',
          matchedHighlights: Array.isArray(entry.matchedHighlights) ? entry.matchedHighlights : [],
          place: mappedPlace,
        };
      })
      .filter(Boolean);

    return {
      prompt: response?.prompt || prompt,
      summary: response?.summary || '',
      recommendations,
      meta: response?.meta || {
        source: 'fallback',
        model: 'gemini-2.5-flash',
        cached: false,
        totalCandidates: recommendations.length,
      },
    };
  },

  async assistPlaceDescriptionWithAi({ prompt, currentText, history, context, signal } = {}) {
    return await request('/ai/assist/place-description', {
      method: 'POST',
      body: JSON.stringify({
        prompt,
        ...(currentText ? { currentText } : {}),
        ...(Array.isArray(history) && history.length > 0 ? { history } : {}),
        ...(context ? { context } : {}),
      }),
      timeout: 20000,
      ...(signal ? { signal } : {}),
    });
  },

  async assistReviewWithAi({ prompt, currentText, history, context, signal } = {}) {
    return await request('/ai/assist/review', {
      method: 'POST',
      body: JSON.stringify({
        prompt,
        ...(currentText ? { currentText } : {}),
        ...(Array.isArray(history) && history.length > 0 ? { history } : {}),
        ...(context ? { context } : {}),
      }),
      timeout: 20000,
      ...(signal ? { signal } : {}),
    });
  },

  async assistThreadWithAi({ prompt, currentText, history, context, signal } = {}) {
    return await request('/ai/assist/thread', {
      method: 'POST',
      body: JSON.stringify({
        prompt,
        ...(currentText ? { currentText } : {}),
        ...(Array.isArray(history) && history.length > 0 ? { history } : {}),
        ...(context ? { context } : {}),
      }),
      timeout: 20000,
      ...(signal ? { signal } : {}),
    });
  },

  async assistAdminAuditWithAi({ placeId, mode = 'place', signal } = {}) {
    return await request('/ai/assist/admin-audit', {
      method: 'POST',
      body: JSON.stringify({ placeId, mode }),
      timeout: 20000,
      ...(signal ? { signal } : {}),
    });
  },

  async getPlaceById(id, { lat, lng, signal } = {}) {
    const params = new URLSearchParams();
    if (
      typeof lat === 'number' &&
      typeof lng === 'number' &&
      Number.isFinite(lat) &&
      Number.isFinite(lng)
    ) {
      params.append('lat', String(lat));
      params.append('lng', String(lng));
    }
    const qs = params.toString() ? `?${params.toString()}` : '';
    const place = await request(`/places/${id}${qs}`, {
      skipAuth: true,
      ...(signal ? { signal } : {}),
    });
    if (!place) {
      throw new Error('Tempat tidak ditemukan.');
    }
    return mapDbPlaceToUi(place);
  },

  async createPlace(placeData) {
    const rawCatList =
      Array.isArray(placeData.categories) && placeData.categories.length > 0
        ? placeData.categories
        : [placeData.category];
    const cleanCategories = Array.from(
      new Set(
        rawCatList
          .filter(Boolean)
          .map((cat) => normalizePlaceCategoryPayload(cat)),
      ),
    );
    const cleanCategory = cleanCategories[0] || normalizePlaceCategoryPayload(placeData.category);

    const payload = {
      name: String(placeData.name || '').trim(),
      category: cleanCategory,
      categories: cleanCategories.length > 0 ? cleanCategories : [cleanCategory],
      address: String(placeData.address || '').trim(),
      city: String(placeData.city || '').trim(),
      latitude: Number(placeData.latitude),
      longitude: Number(placeData.longitude),
      coverImageUrl:
        placeData.coverImageUrl || placeData.cover_image_url || undefined,
      priceRange: placeData.priceRange ?? placeData.price_range ?? undefined,
      openStatus: placeData.openStatus ?? placeData.open_status ?? undefined,
      description: placeData.description ?? '',
      facilities: Array.isArray(placeData.facilities) ? placeData.facilities : [],
      openingHours: placeData.openingHours ?? placeData.opening_hours ?? undefined,
      recommendedMenu:
        placeData.recommendedMenu ?? placeData.recommended_menu ?? '',
      menus: Array.isArray(placeData.menus) ? placeData.menus : [],
      menuImages: toStringUrlArray(placeData.menuImages ?? placeData.menu_images),
      venuePhotos: toStringUrlArray(placeData.venuePhotos ?? placeData.venue_photos),
      bookingUrl: placeData.bookingUrl ?? placeData.booking_url ?? undefined,
      contactPhone:
        placeData.contactPhone ?? placeData.contact_phone ?? undefined,
      instagram: placeData.instagram ?? undefined,
      requestPartnership: Boolean(placeData.requestPartnership),
      ...(placeData.requestPartnership
        ? {
            picName: placeData.picName ?? placeData.pic_name ?? undefined,
            picRole: placeData.picRole ?? placeData.pic_role ?? undefined,
            picEmail: placeData.picEmail ?? placeData.pic_email ?? undefined,
            legalDoc: placeData.legalDoc ?? placeData.legal_doc ?? undefined,
            proofUrl: placeData.proofUrl ?? placeData.proof_url ?? undefined,
            partnershipServices:
              placeData.partnershipServices ??
              placeData.partnership_services ??
              undefined,
            partnershipNotes:
              placeData.partnershipNotes ??
              placeData.partnership_notes ??
              undefined,
          }
        : {}),
    };

    const result = await request('/places', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    const mapped = mapDbPlaceToUi(result);
    return {
      ...mapped,
      gamification: result?.gamification || null,
      notification: result?.notification || null,
    };
  },

  async updatePlace(placeId, placeData = {}) {
    if (!placeId) {
      throw new Error('ID tempat wajib tersedia untuk memperbarui data.');
    }

    const payload = {};
    if (placeData.name !== undefined) payload.name = String(placeData.name || '').trim();
    if (placeData.categories !== undefined) {
      const rawList = Array.isArray(placeData.categories)
        ? placeData.categories
        : [placeData.categories];
      const cleanCategories = Array.from(
        new Set(
          rawList
            .filter(Boolean)
            .map((cat) => normalizePlaceCategoryPayload(cat)),
        ),
      );
      if (cleanCategories.length > 0) {
        payload.categories = cleanCategories;
        payload.category = cleanCategories[0];
      }
    } else if (placeData.category !== undefined) {
      payload.category = normalizePlaceCategoryPayload(placeData.category);
    }
    if (placeData.address !== undefined) {
      payload.address = String(placeData.address || '').trim();
    }
    if (placeData.city !== undefined) payload.city = String(placeData.city || '').trim();
    if (placeData.latitude !== undefined && placeData.longitude !== undefined) {
      payload.latitude = Number(placeData.latitude);
      payload.longitude = Number(placeData.longitude);
    }

    const coverUrl = placeData.coverImageUrl ?? placeData.cover_image_url;
    if (coverUrl !== undefined) {
      payload.coverImageUrl = coverUrl ? String(coverUrl).trim() : null;
    }

    const priceRange = placeData.priceRange ?? placeData.price_range;
    if (priceRange !== undefined) {
      payload.priceRange = priceRange ? String(priceRange).trim() : null;
    }

    const openStatus = placeData.openStatus ?? placeData.open_status;
    if (openStatus !== undefined) {
      payload.openStatus = openStatus ? String(openStatus).trim() : null;
    }

    if (placeData.description !== undefined) {
      payload.description = String(placeData.description ?? '').trim();
    }

    const openingHours = placeData.openingHours ?? placeData.opening_hours;
    if (openingHours !== undefined) {
      payload.openingHours = openingHours;
    }

    if (placeData.facilities !== undefined) {
      payload.facilities = Array.isArray(placeData.facilities)
        ? placeData.facilities.map((f) => String(f).trim()).filter(Boolean)
        : [];
    }

    const recommendedMenu =
      placeData.recommendedMenu ?? placeData.recommended_menu;
    if (recommendedMenu !== undefined) {
      payload.recommendedMenu = recommendedMenu
        ? String(recommendedMenu).trim()
        : null;
    }

    if (placeData.menus !== undefined) {
      payload.menus = sanitizeMenuItemsForApi(placeData.menus);
    }

    const menuImages = placeData.menuImages ?? placeData.menu_images;
    if (menuImages !== undefined) {
      payload.menuImages = toStringUrlArray(menuImages);
    }

    const venuePhotos = placeData.venuePhotos ?? placeData.venue_photos;
    if (venuePhotos !== undefined) {
      payload.venuePhotos = toStringUrlArray(venuePhotos);
    }

    const bookingUrl = placeData.bookingUrl ?? placeData.booking_url;
    if (bookingUrl !== undefined) {
      payload.bookingUrl = bookingUrl ? String(bookingUrl).trim() : null;
    }

    const contactPhone = placeData.contactPhone ?? placeData.contact_phone;
    if (contactPhone !== undefined) {
      payload.contactPhone = contactPhone ? String(contactPhone).trim() : null;
    }

    if (placeData.instagram !== undefined) {
      payload.instagram = placeData.instagram
        ? String(placeData.instagram).trim()
        : null;
    }

    if (placeData.requestPartnership) {
      payload.requestPartnership = true;
      if (placeData.picName ?? placeData.pic_name) {
        payload.picName = placeData.picName ?? placeData.pic_name;
      }
      if (placeData.picRole ?? placeData.pic_role) {
        payload.picRole = placeData.picRole ?? placeData.pic_role;
      }
      if (placeData.picEmail ?? placeData.pic_email) {
        payload.picEmail = placeData.picEmail ?? placeData.pic_email;
      }
      if (placeData.legalDoc ?? placeData.legal_doc) {
        payload.legalDoc = placeData.legalDoc ?? placeData.legal_doc;
      }
      if (placeData.proofUrl ?? placeData.proof_url) {
        payload.proofUrl = placeData.proofUrl ?? placeData.proof_url;
      }
      if (placeData.partnershipServices ?? placeData.partnership_services) {
        payload.partnershipServices =
          placeData.partnershipServices ?? placeData.partnership_services;
      }
      if (placeData.partnershipNotes ?? placeData.partnership_notes) {
        payload.partnershipNotes =
          placeData.partnershipNotes ?? placeData.partnership_notes;
      }
    }

    const result = await request(`/places/${placeId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });

    return mapDbPlaceToUi(result);
  },

  async applyPartnershipForExistingPlace(placeId, partnershipData) {
    const result = await request(`/places/${placeId}/partnership`, {
      method: 'POST',
      body: JSON.stringify(partnershipData),
    });
    return mapDbPlaceToUi(result);
  },

  async getAdminPlaces({ status = 'all', partnershipStatus = 'all' } = {}) {
    const params = new URLSearchParams();
    if (status && status !== 'all') params.append('status', status);
    if (partnershipStatus && partnershipStatus !== 'all') params.append('partnershipStatus', partnershipStatus);

    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await request(`/places/admin/list${qs}`);
    if (Array.isArray(data)) {
      return data.map(mapDbPlaceToUi).filter(Boolean);
    }
    return [];
  },

  async updatePlaceStatus(placeId, newStatus, notes = '') {
    const payload = {
      status: String(newStatus || '').trim().toUpperCase(),
    };
    if (notes && String(notes).trim()) {
      payload.notes = String(notes).trim();
    }
    const result = await request(`/places/${placeId}/status`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return mapDbPlaceToUi(result);
  },

  async updatePartnershipStatus(placeId, newPartnershipStatus, isPartner = false, notes = '') {
    const payload = {
      partnershipStatus: String(newPartnershipStatus || 'NONE').trim().toUpperCase(),
      isPartner: Boolean(isPartner),
    };
    if (notes && String(notes).trim()) {
      payload.notes = String(notes).trim();
    }
    const result = await request(`/places/${placeId}/partnership-status`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return mapDbPlaceToUi(result) || result;
  },

  async getManagedUsers({ search = '', role = 'ALL', status = 'all' } = {}) {
    const params = new URLSearchParams();
    if (search && String(search).trim()) params.set('search', String(search).trim());
    if (role && role !== 'ALL') params.set('role', String(role).trim().toUpperCase());
    if (status && status !== 'all') params.set('status', String(status).trim().toLowerCase());
    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await request(`/users/admin/users${qs}`);
    return {
      users: Array.isArray(data?.users) ? data.users : [],
      summary: data?.summary || {
        total: 0,
        activeCount: 0,
        suspendedCount: 0,
        roleCounts: { USER: 0, OWNER: 0, ADMIN: 0, SUPER_ADMIN: 0 },
      },
    };
  },

  async updateManagedUserRole(userId, role) {
    return await request(`/users/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role: String(role || '').trim().toUpperCase() }),
    });
  },

  async updateManagedUserStatus(userId, isActive, reason = '') {
    const payload = { isActive: Boolean(isActive) };
    if (reason && String(reason).trim()) {
      payload.reason = String(reason).trim();
    }
    return await request(`/users/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async getAdminUsers() {
    const data = await request('/users/admin-list');
    return Array.isArray(data) ? data : [];
  },

  async createAdminUser({ email, password, name }) {
    const res = await request('/users/admin', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
    return res?.user || res;
  },

  async deleteAdminUser(adminId) {
    return await request(`/users/admin/${adminId}`, {
      method: 'DELETE',
    });
  },

  async getMyPlaces(userId) {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    const data = await request(`/places/my${qs}`);
    if (Array.isArray(data)) {
      return data.map(mapDbPlaceToUi).filter(Boolean);
    }
    return [];
  },

  async getMyBusinessClaims() {
    const data = await request('/users/business-claims');
    return Array.isArray(data) ? data : [];
  },

  async getPosts({ page = 1, limit = 10, postType, search } = {}) {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    if (postType && postType !== 'all') {
      params.set('postType', String(postType).trim().toUpperCase());
    }
    if (search && String(search).trim()) {
      params.set('search', String(search).trim());
    }

    const res = await request(`/posts?${params.toString()}`);
    if (Array.isArray(res)) {
      return {
        data: res,
        meta: {
          page: 1,
          limit: res.length || limit,
          total: res.length,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false,
        },
      };
    }

    return {
      data: Array.isArray(res?.data) ? res.data : [],
      meta: res?.meta || {
        page,
        limit,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  async createPost(postData) {
    const payload = {
      content: String(postData?.content || '').trim(),
      postType: postData?.postType
        ? String(postData.postType).trim().toUpperCase()
        : 'THREAD',
    };
    if (postData?.placeId) payload.placeId = postData.placeId;
    if (postData?.imageUrl) payload.imageUrl = postData.imageUrl;

    return await request('/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async toggleLikePost(postId) {
    return await request(`/posts/${postId}/like`, {
      method: 'POST',
    });
  },

  async addPostComment(postId, commentData) {
    const payload = {
      message: String(commentData?.message ?? commentData?.text ?? '').trim(),
    };
    if (commentData?.parentId) {
      payload.parentId = commentData.parentId;
    }

    return await request(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deletePost(postId) {
    return await request(`/posts/${postId}`, {
      method: 'DELETE',
    });
  },

  async getRewards({ type } = {}) {
    const qs = type && type !== 'all' ? `?type=${encodeURIComponent(type)}` : '';
    const rewards = await request(`/rewards${qs}`, { skipAuth: true });
    return Array.isArray(rewards) ? rewards : [];
  },

  async getBadges() {
    const badges = await request('/rewards/badges', { skipAuth: true });
    return Array.isArray(badges) ? badges : [];
  },

  async claimReward(rewardId) {
    return await request('/rewards/claim', {
      method: 'POST',
      body: JSON.stringify({ rewardId }),
    });
  },

  async getMyClaims() {
    const claims = await request('/rewards/my-claims');
    return Array.isArray(claims) ? claims : [];
  },

  async getUserProfile() {
    return await request('/users/profile');
  },

  async updateUserProfile(profileData = {}) {
    const payload = {};
    if (profileData.name !== undefined) payload.name = profileData.name;
    if (profileData.fullName !== undefined) payload.fullName = profileData.fullName;
    if (profileData.phone !== undefined) payload.phone = profileData.phone;
    if (profileData.phoneNumber !== undefined) payload.phoneNumber = profileData.phoneNumber;
    if (profileData.campus !== undefined) payload.campus = profileData.campus;
    if (profileData.avatarUrl !== undefined) payload.avatarUrl = profileData.avatarUrl;
    return await request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async getUserActivity() {
    return await request('/users/activity');
  },

  async getFavorites() {
    const data = await request('/users/favorites');
    return Array.isArray(data) ? data : [];
  },

  async toggleFavorite(placeId) {
    return await request('/users/favorites', {
      method: 'POST',
      body: JSON.stringify({ placeId }),
    });
  },

  async clearFavorites() {
    return await request('/users/favorites', {
      method: 'DELETE',
    });
  },

  async getNotifications() {
    const data = await request('/users/notifications');
    return Array.isArray(data) ? data : [];
  },

  async markNotificationsRead({ notifId, notifIds, markAll } = {}) {
    const payload = {};
    if (notifId) payload.notifId = notifId;
    if (Array.isArray(notifIds) && notifIds.length > 0) payload.notifIds = notifIds;
    if (markAll) payload.markAll = true;
    return await request('/users/notifications/read', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteNotifications({ notifId, notifIds, deleteAll } = {}) {
    const payload = {};
    if (notifId) payload.notifId = notifId;
    if (Array.isArray(notifIds) && notifIds.length > 0) payload.notifIds = notifIds;
    if (deleteAll) payload.deleteAll = true;
    return await request('/users/notifications/delete', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async submitBusinessClaim(claimData = {}) {
    const payload = {
      businessName: claimData.businessName,
      contactPerson: claimData.contactPerson,
      whatsappNumber: claimData.whatsappNumber,
      ...(claimData.placeId ? { placeId: claimData.placeId } : {}),
      ...(claimData.socialMediaLink ? { socialMediaLink: claimData.socialMediaLink } : {}),
      ...(claimData.proofUrl ? { proofUrl: claimData.proofUrl } : {}),
      ...(claimData.legalDoc ? { legalDoc: claimData.legalDoc } : {}),
      ...(claimData.partnershipType ? { partnershipType: claimData.partnershipType } : {}),
      ...(claimData.notes ? { notes: claimData.notes } : {}),
    };
    return await request('/users/business-claim', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteBusinessClaim(claimId) {
    return await request(`/users/business-claim/${claimId}`, {
      method: 'DELETE',
    });
  },

  async deletePartnership(placeId, userId) {
    const qs = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return await request(`/places/${placeId}/partnership${qs}`, {
      method: 'DELETE',
    });
  },

  async deletePlace(placeId) {
    return await request(`/places/${placeId}`, {
      method: 'DELETE',
    });
  },

  async getPlaceReviews(placeId, { signal } = {}) {
    if (!placeId) return [];
    const reviews = await request(`/places/${placeId}/reviews`, {
      skipAuth: true,
      ...(signal ? { signal } : {}),
    });
    return Array.isArray(reviews) ? reviews : [];
  },

  async upsertPlaceReview(
    placeId,
    {
      score,
      reviewText,
      rating,
      text,
      photoUrls,
      visitWith,
      facilityScore,
      atmosphereScore,
      valueScore,
      serviceScore,
      method = 'POST',
    } = {},
  ) {
    const cleanScore = Number(score ?? rating ?? 5);
    const cleanText = String(reviewText ?? text ?? '').trim();
    const payload = {
      score: cleanScore,
      reviewText: cleanText,
      ...(Array.isArray(photoUrls) ? { photoUrls } : {}),
      ...(visitWith !== undefined ? { visitWith } : {}),
      ...(facilityScore !== undefined ? { facilityScore } : {}),
      ...(atmosphereScore !== undefined ? { atmosphereScore } : {}),
      ...(valueScore !== undefined ? { valueScore } : {}),
      ...(serviceScore !== undefined ? { serviceScore } : {}),
    };
    return await request(`/places/${placeId}/reviews`, {
      method,
      body: JSON.stringify(payload),
    });
  },

  async addPlaceReview(placeId, payload) {
    return await this.upsertPlaceReview(placeId, { ...payload, method: 'POST' });
  },

  async deleteMyPlaceReview(placeId) {
    return await request(`/places/${placeId}/reviews/me`, {
      method: 'DELETE',
    });
  },

  async getPlaceReservations(placeId, { status, date, signal } = {}) {
    if (!placeId) return [];
    const params = new URLSearchParams();
    if (status && String(status).toUpperCase() !== 'ALL') {
      params.set('status', String(status).trim().toUpperCase());
    }
    if (date && String(date).trim()) {
      params.set('date', String(date).trim());
    }
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await request(`/places/${placeId}/reservations${qs}`, {
      ...(signal ? { signal } : {}),
    });
    return Array.isArray(res) ? res.map(mapReservationToUi).filter(Boolean) : [];
  },

  async createReservation(placeId, reservationData = {}) {
    const payload = {
      reservationDate: String(
        reservationData.reservationDate || reservationData.date || '',
      ).trim(),
      reservationTime: String(
        reservationData.reservationTime || reservationData.time || '',
      ).trim(),
      guestsCount: Number(reservationData.guestsCount) || 1,
      ...(reservationData.guestName ? { guestName: String(reservationData.guestName).trim() } : {}),
      ...(reservationData.campus ? { campus: String(reservationData.campus).trim() } : {}),
      ...(reservationData.phone ? { phone: String(reservationData.phone).trim() } : {}),
      ...(reservationData.needs ? { needs: String(reservationData.needs).trim() } : {}),
      ...(reservationData.seatingArea
        ? { seatingArea: String(reservationData.seatingArea).trim() }
        : {}),
      ...(reservationData.specialRequests
        ? { specialRequests: String(reservationData.specialRequests).trim() }
        : {}),
    };
    const res = await request(`/places/${placeId}/reservations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapReservationToUi(res);
  },

  async updateReservationStatus(placeId, reservationId, status) {
    if (!placeId || !reservationId) {
      throw new Error('ID tempat dan ID reservasi wajib tersedia.');
    }
    const res = await request(
      `/places/${placeId}/reservations/${reservationId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status: String(status || '').trim().toUpperCase(),
        }),
      },
    );
    return mapReservationToUi(res);
  },

  async verifyAndSyncOwnerRole() {
    return await request('/users/revert-owner-if-no-partners', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  async replyToReview(placeId, reviewId, ownerReply) {
    if (!placeId || !reviewId) {
      throw new Error('ID tempat dan ID ulasan wajib tersedia.');
    }
    return await request(`/places/${placeId}/reviews/${reviewId}/reply`, {
      method: 'PATCH',
      body: JSON.stringify({
        ownerReply: String(ownerReply || '').trim(),
      }),
    });
  },

  async getPlacePromotions(placeId, { signal } = {}) {
    if (!placeId) return [];
    const data = await request(`/places/${placeId}/promotions`, {
      ...(signal ? { signal } : {}),
    });
    return Array.isArray(data) ? data.map(mapPromotionToUi).filter(Boolean) : [];
  },

  async createPlacePromotion(placeId, promotionData = {}) {
    if (!placeId) {
      throw new Error('ID tempat wajib tersedia untuk mengajukan promosi.');
    }
    const payload = {
      title: String(promotionData.title || '').trim(),
      bannerUrl: String(promotionData.bannerUrl || '').trim(),
      startDate: String(promotionData.startDate || '').trim(),
      endDate: String(promotionData.endDate || '').trim(),
      ...(promotionData.subtitle !== undefined
        ? { subtitle: promotionData.subtitle ? String(promotionData.subtitle).trim() : null }
        : {}),
      ...(promotionData.targetUrl !== undefined
        ? { targetUrl: promotionData.targetUrl ? String(promotionData.targetUrl).trim() : null }
        : {}),
    };
    const res = await request(`/places/${placeId}/promotions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapPromotionToUi(res);
  },

  async getPlaceReviewInsight(placeId, { forceRefresh = false, signal } = {}) {
    if (!placeId) {
      throw new Error('ID tempat wajib tersedia.');
    }
    return await request(`/places/${placeId}/ai-insight`, {
      method: 'POST',
      body: JSON.stringify({ forceRefresh: Boolean(forceRefresh) }),
      timeout: 20000,
      ...(signal ? { signal } : {}),
    });
  },

  async getActivePromotions({ signal } = {}) {
    const data = await request('/places/promotions/active', {
      skipAuth: true,
      ...(signal ? { signal } : {}),
    });
    return Array.isArray(data) ? data.map(mapPromotionToUi).filter(Boolean) : [];
  },

  async getAdminPromotions({ status = 'ALL', search = '' } = {}) {
    const params = new URLSearchParams();
    if (status && status !== 'ALL') params.set('status', String(status).trim().toUpperCase());
    if (search && String(search).trim()) params.set('search', String(search).trim());
    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await request(`/places/admin/promotions${qs}`);
    return Array.isArray(data) ? data.map(mapPromotionToUi).filter(Boolean) : [];
  },

  async createAdminPromotion(promotionData = {}) {
    const isFallback = Boolean(promotionData.isFallback);
    const cleanPlaceId = promotionData.placeId ? String(promotionData.placeId).trim() : null;
    const cleanStart = promotionData.startDate ? String(promotionData.startDate).trim() : null;
    const cleanEnd = promotionData.endDate ? String(promotionData.endDate).trim() : null;
    const payload = {
      isFallback,
      placeId: cleanPlaceId,
      title: String(promotionData.title || '').trim(),
      bannerUrl: String(promotionData.bannerUrl || '').trim(),
      ...(cleanStart ? { startDate: cleanStart } : {}),
      ...(cleanEnd ? { endDate: cleanEnd } : {}),
      ...(promotionData.subtitle !== undefined
        ? { subtitle: promotionData.subtitle ? String(promotionData.subtitle).trim() : null }
        : {}),
      ...(promotionData.targetUrl !== undefined
        ? { targetUrl: promotionData.targetUrl ? String(promotionData.targetUrl).trim() : null }
        : {}),
      ...(promotionData.status ? { status: String(promotionData.status).trim().toUpperCase() } : {}),
    };
    const res = await request('/places/admin/promotions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapPromotionToUi(res);
  },

  async updateAdminPromotion(promoId, promotionData = {}) {
    const payload = {};
    if (promotionData.placeId !== undefined) {
      payload.placeId = promotionData.placeId ? String(promotionData.placeId).trim() : null;
    }
    if (promotionData.isFallback !== undefined) {
      payload.isFallback = Boolean(promotionData.isFallback);
    }
    if (promotionData.status !== undefined) payload.status = String(promotionData.status).trim().toUpperCase();
    if (promotionData.adminNotes !== undefined) {
      payload.adminNotes = promotionData.adminNotes ? String(promotionData.adminNotes).trim() : null;
    }
    if (promotionData.title !== undefined) payload.title = String(promotionData.title || '').trim();
    if (promotionData.subtitle !== undefined) {
      payload.subtitle = promotionData.subtitle ? String(promotionData.subtitle).trim() : null;
    }
    if (promotionData.bannerUrl !== undefined) payload.bannerUrl = String(promotionData.bannerUrl || '').trim();
    if (promotionData.targetUrl !== undefined) {
      payload.targetUrl = promotionData.targetUrl ? String(promotionData.targetUrl).trim() : null;
    }
    if (promotionData.startDate !== undefined) payload.startDate = String(promotionData.startDate).trim();
    if (promotionData.endDate !== undefined) payload.endDate = String(promotionData.endDate).trim();

    const res = await request(`/places/admin/promotions/${promoId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return mapPromotionToUi(res);
  },

  async deleteAdminPromotion(promoId) {
    return await request(`/places/admin/promotions/${promoId}`, {
      method: 'DELETE',
    });
  },

  async getAdminReviews({ search = '' } = {}) {
    const params = new URLSearchParams();
    if (search && String(search).trim()) params.set('search', String(search).trim());
    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await request(`/places/admin/reviews${qs}`);
    return Array.isArray(data) ? data : [];
  },

  async deleteAdminReview(reviewId) {
    return await request(`/places/admin/reviews/${reviewId}`, {
      method: 'DELETE',
    });
  },

  async getAdminRewards() {
    const data = await request('/rewards/admin');
    return Array.isArray(data) ? data : [];
  },

  async createAdminReward(rewardData = {}) {
    const payload = {
      title: String(rewardData.title || '').trim(),
      rewardType: String(rewardData.rewardType || 'VOUCHER').trim().toUpperCase(),
      pointCost: Number(rewardData.pointCost) || 100,
      stock: Number(rewardData.stock) ?? 0,
      merchant: String(rewardData.merchant || '').trim(),
      imageUrl: String(rewardData.imageUrl || '').trim(),
      voucherCode: rewardData.voucherCode ? String(rewardData.voucherCode).trim() : null,
      description: rewardData.description ? String(rewardData.description).trim() : null,
      isActive: rewardData.isActive !== undefined ? Boolean(rewardData.isActive) : true,
    };
    return await request('/rewards/admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateAdminReward(rewardId, rewardData = {}) {
    const payload = {};
    if (rewardData.title !== undefined) payload.title = String(rewardData.title || '').trim();
    if (rewardData.rewardType !== undefined) payload.rewardType = String(rewardData.rewardType).trim().toUpperCase();
    if (rewardData.pointCost !== undefined) payload.pointCost = Number(rewardData.pointCost);
    if (rewardData.stock !== undefined) payload.stock = Number(rewardData.stock);
    if (rewardData.merchant !== undefined) payload.merchant = String(rewardData.merchant || '').trim();
    if (rewardData.imageUrl !== undefined) payload.imageUrl = String(rewardData.imageUrl || '').trim();
    if (rewardData.voucherCode !== undefined) {
      payload.voucherCode = rewardData.voucherCode ? String(rewardData.voucherCode).trim() : null;
    }
    if (rewardData.description !== undefined) {
      payload.description = rewardData.description ? String(rewardData.description).trim() : null;
    }
    if (rewardData.isActive !== undefined) payload.isActive = Boolean(rewardData.isActive);
    return await request(`/rewards/admin/${rewardId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteAdminReward(rewardId) {
    return await request(`/rewards/admin/${rewardId}`, {
      method: 'DELETE',
    });
  },

  async getAdminRewardClaims({ status = 'ALL', search = '' } = {}) {
    const params = new URLSearchParams();
    if (status && status !== 'ALL') params.set('status', String(status).trim().toUpperCase());
    if (search && String(search).trim()) params.set('search', String(search).trim());
    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await request(`/rewards/admin/claims${qs}`);
    return Array.isArray(data) ? data : [];
  },

  async completeAdminRewardClaim(claimId, { claimCode, status = 'COMPLETED' } = {}) {
    const payload = {
      status: String(status || 'COMPLETED').trim().toUpperCase(),
      ...(claimCode && String(claimCode).trim()
        ? { claimCode: String(claimCode).trim().toUpperCase() }
        : {}),
    };
    return await request(`/rewards/admin/claims/${claimId}/complete`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async createAdminBadge(badgeData = {}) {
    const payload = {
      name: String(badgeData.name || '').trim(),
      tierName: String(badgeData.tierName || '').trim(),
      minXp: Number(badgeData.minXp) || 0,
      maxXp: Number(badgeData.maxXp) || 999999,
      icon: String(badgeData.icon || 'military_tech').trim(),
      badgeColor: String(badgeData.badgeColor || '#56650F').trim(),
      description: badgeData.description ? String(badgeData.description).trim() : null,
      perks: Array.isArray(badgeData.perks)
        ? badgeData.perks.map((p) => String(p).trim()).filter(Boolean)
        : [],
    };
    return await request('/rewards/admin/badges', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateAdminBadge(badgeId, badgeData = {}) {
    const payload = {};
    if (badgeData.name !== undefined) payload.name = String(badgeData.name || '').trim();
    if (badgeData.tierName !== undefined) payload.tierName = String(badgeData.tierName || '').trim();
    if (badgeData.minXp !== undefined) payload.minXp = Number(badgeData.minXp);
    if (badgeData.maxXp !== undefined) payload.maxXp = Number(badgeData.maxXp);
    if (badgeData.icon !== undefined) payload.icon = String(badgeData.icon || '').trim();
    if (badgeData.badgeColor !== undefined) payload.badgeColor = String(badgeData.badgeColor || '').trim();
    if (badgeData.description !== undefined) {
      payload.description = badgeData.description ? String(badgeData.description).trim() : null;
    }
    if (badgeData.perks !== undefined) {
      payload.perks = Array.isArray(badgeData.perks)
        ? badgeData.perks.map((p) => String(p).trim()).filter(Boolean)
        : [];
    }
    return await request(`/rewards/admin/badges/${badgeId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteAdminBadge(badgeId) {
    return await request(`/rewards/admin/badges/${badgeId}`, {
      method: 'DELETE',
    });
  },
};
