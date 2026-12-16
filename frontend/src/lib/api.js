/**
 * pNongki! Centralized API Client
 * Mengarahkan seluruh permintaan data frontend ke backend NestJS API via fetch.
 * Arsitektur Single Point of Entry: Client -> Backend NestJS -> Supabase Database.
 */

const API_BASE_URL = import.meta.env?.VITE_BACKEND_API_URL || 'http://localhost:3000/api';

export const MAX_IMAGE_UPLOAD_BYTES = 2 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_IMAGE_EXTENSION_PATTERN = /\.(jpe?g|png|webp)$/i;

const ACCESS_TOKEN_KEY = 'pnongki_access_token';
const REFRESH_TOKEN_KEY = 'pnongki_refresh_token';
const AUTH_USER_KEY = 'pnongki_auth_user';
const AUTH_PUBLIC_ENDPOINTS = new Set(['/auth/login', '/auth/register', '/auth/refresh']);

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
  const roleCode = String(rawUser.roleCode || rawUser.role || 'MAHASISWA').toUpperCase();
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
        extractErrorMessage(errorData, `HTTP ${response.status} saat menghubungi ${endpoint}`),
      );
      error.status = response.status;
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
      throw new Error('Permintaan ke backend API melebihi batas waktu (timeout). Pastikan server backend sedang berjalan.');
    }
    if (err.message && err.message.includes('Failed to fetch')) {
      throw new Error('Tidak dapat terhubung ke server backend API pNongki. Pastikan server backend berjalan di http://localhost:3000.');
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

  const catRaw = (item.category || 'nongkrong').toLowerCase();
  let categoryLabel = 'NONGKRONG & CHILL';
  let categoryKey = 'nongkrong';
  if (catRaw.includes('nugas')) {
    categoryLabel = 'NUGAS & CO-WORKING';
    categoryKey = 'nugas';
  } else if (catRaw.includes('olahraga')) {
    categoryLabel = 'OLAHRAGA & AKTIVITAS';
    categoryKey = 'olahraga';
  } else if (catRaw.includes('fasilitas') || catRaw.includes('publik')) {
    categoryLabel = 'FASILITAS PUBLIK';
    categoryKey = 'fasilitas-umum';
  }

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
      throw new Error('Tempat tidak ditemukan di database.');
    }
    return mapDbPlaceToUi(place);
  },

  async createPlace(placeData) {
    const rawCat = String(placeData.category || 'nongkrong')
      .toUpperCase()
      .trim()
      .replace(/-/g, '_');
    let cleanCategory = 'NONGKRONG';
    if (rawCat.includes('FASILITAS') || rawCat.includes('PUBLIK') || rawCat.includes('TAMAN')) {
      cleanCategory = 'FASILITAS_PUBLIK';
    } else if (rawCat.includes('NUGAS') || rawCat.includes('KERJA') || rawCat.includes('COWORKING')) {
      cleanCategory = 'NUGAS';
    } else if (rawCat.includes('OLAHRAGA') || rawCat.includes('SPORT') || rawCat.includes('FITNESS')) {
      cleanCategory = 'OLAHRAGA';
    }

    const toStringArray = (list) =>
      Array.isArray(list)
        ? list
            .map((entry) =>
              typeof entry === 'string'
                ? entry.trim()
                : entry?.url || entry?.image || '',
            )
            .filter(Boolean)
        : [];

    const payload = {
      name: String(placeData.name || '').trim(),
      category: cleanCategory,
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
      menuImages: toStringArray(placeData.menuImages ?? placeData.menu_images),
      venuePhotos: toStringArray(placeData.venuePhotos ?? placeData.venue_photos),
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

  async updatePlaceStatus(placeId, newStatus) {
    const result = await request(`/places/${placeId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status: newStatus }),
    });
    return mapDbPlaceToUi(result);
  },

  async updatePartnershipStatus(placeId, newPartnershipStatus, isPartner = false) {
    const result = await request(`/places/${placeId}/partnership-status`, {
      method: 'PUT',
      body: JSON.stringify({
        partnershipStatus: newPartnershipStatus,
        isPartner: Boolean(isPartner),
      }),
    });
    return mapDbPlaceToUi(result) || result;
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
    if (!userId) return [];
    const data = await request(`/places/my?userId=${userId}`);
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

  async getPlaceReservations(placeId) {
    if (!placeId) return [];
    const res = await request(`/places/${placeId}/reservations`);
    return Array.isArray(res) ? res : [];
  },

  async createReservation(placeId, reservationData) {
    return await request(`/places/${placeId}/reservations`, {
      method: 'POST',
      body: JSON.stringify(reservationData),
    });
  },

  async verifyAndSyncOwnerRole() {
    return await request('/users/revert-owner-if-no-partners', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },
};
