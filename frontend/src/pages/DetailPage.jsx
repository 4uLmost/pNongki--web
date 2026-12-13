import React, { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../lib/api';
import { buildLocationFromCoords, calculateHaversineKm } from '../lib/location';
import { useAuth } from '../context/useAuth';
import { useLocation } from '../context/useLocation';
import {
  DEFAULT_SLIDES,
  getTransitGuide,
} from '../components/detail/detailData';
import DetailBreadcrumb from '../components/detail/DetailBreadcrumb';
import DetailHeader from '../components/detail/DetailHeader';
import DetailHeroGallery from '../components/detail/DetailHeroGallery';
import DetailNavTabs from '../components/detail/DetailNavTabs';
import DetailOverviewTab from '../components/detail/DetailOverviewTab';
import DetailMenuTab from '../components/detail/DetailMenuTab';
import DetailReviewsTab from '../components/detail/DetailReviewsTab';
import DetailTransitTab from '../components/detail/DetailTransitTab';
import DetailLightboxModal from '../components/detail/DetailLightboxModal';

export default function DetailPage({
  place,
  selectedPlaceId = null,
  isLoading = false,
  loadError = null,
  onRetry,
  favorites = [],
  onToggleFavorite,
  onPlaceUpdated,
  onNavigate,
  onBack,
  onInviteClick,
  currentCity = 'Kampus ITB & Dago, Bandung',
}) {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  const [activeTab, setActiveTab] = useState('fasilitas');
  const [selectedMenuCategory, setSelectedMenuCategory] = useState('all');
  const [menuPage, setMenuPage] = useState(1);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxMode, setLightboxMode] = useState('single');
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const [bookingGuestCount, setBookingGuestCount] = useState(2);
  const [bookingDate, setBookingDate] = useState(() => {
    try {
      return new Date().toISOString().split('T')[0];
    } catch {
      return '2026-11-08';
    }
  });
  const [bookingTime, setBookingTime] = useState('14:00');
  const [bookingSeating, setBookingSeating] = useState('indoor');
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingCode, setBookingCode] = useState('PNK-842915');

  const auth = useAuth() || {};
  const currentUser = auth.user;
  const currentUserId = currentUser?.id;
  const currentUserName = currentUser?.name || currentUser?.full_name || 'Pengguna pNongki!';
  const { location: userLocation, setLocation: setUserLocation } = useLocation();

  const targetPlaceId = place?.id || selectedPlaceId || null;
  const [detailPlace, setDetailPlace] = useState(place || null);
  const [detailLoading, setDetailLoading] = useState(() => Boolean(targetPlaceId && !place));
  const [detailError, setDetailError] = useState(null);
  const [detailNotFound, setDetailNotFound] = useState(false);
  const [detailFetchTick, setDetailFetchTick] = useState(0);

  const [reviewsList, setReviewsList] = useState([]);
  const [reviewsLoaded, setReviewsLoaded] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsError, setReviewsError] = useState(null);
  const [selectedStarFilter, setSelectedStarFilter] = useState('all');
  const [userRating, setUserRating] = useState(5);
  const [reviewInputText, setReviewInputText] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFormError, setReviewFormError] = useState('');
  const [myReview, setMyReview] = useState(null);
  const [editingMyReview, setEditingMyReview] = useState(false);
  const [editReviewScore, setEditReviewScore] = useState(5);
  const [editReviewText, setEditReviewText] = useState('');

  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);
  const [activeTransitMode, setActiveTransitMode] = useState('angkot');

  const currentPlace =
    detailPlace && targetPlaceId && String(detailPlace.id) === String(targetPlaceId)
      ? detailPlace
      : place || detailPlace;

  const isFavorite = currentPlace ? favorites.includes(currentPlace.id) : false;

  const isPartner = Boolean(
    currentPlace?.is_partner ||
    currentPlace?.isPartner ||
    currentPlace?.partnership_status === 'approved' ||
    currentPlace?.partnership_status === 'active' ||
    currentPlace?.booking_url
  );

  const primaryImage =
    currentPlace?.cover_image_url ||
    currentPlace?.imageUrl ||
    currentPlace?.image ||
    DEFAULT_SLIDES[0].image;

  const getPhotoLabel = (item, defaultIdx = 0) => {
    if (typeof item === 'object' && item !== null) {
      if (item.label) return item.label;
      if (item.badge) return item.badge;
      if (item.category === 'indoor') return 'Area Indoor';
      if (item.category === 'outdoor') return 'Area Outdoor';
      if (item.category === 'facility') return 'Fasilitas & Penunjang';
      if (item.category === 'menu') return 'Menu Tempat';
      if (item.category === 'physical_menu') return 'Buku Menu';
    }
    return defaultIdx === 0 ? 'Area Indoor' : 'Area Outdoor';
  };

  const venuePhotosList = Array.isArray(currentPlace?.venue_photos) ? currentPlace.venue_photos : [];
  const rawMenuImages = Array.isArray(currentPlace?.menu_images) ? currentPlace.menu_images : [];
  const rawMenuItems = Array.isArray(currentPlace?.menus) ? currentPlace.menus : [];

  const builtHeroSlides = [];

  // 1. Foto Sampul / Cover
  if (primaryImage) {
    builtHeroSlides.push({
      id: 'cover',
      image: primaryImage,
      badge: 'Foto Utama',
      title: currentPlace?.name || 'Area Tempat',
      category: 'venue',
      tag: 'Area Tempat',
      desc: currentPlace?.address || 'Spot nongki & nugas',
    });
  }

  // 2. Foto Area & Fasilitas (Indoor, Outdoor, dsb)
  venuePhotosList.forEach((vp, i) => {
    const img = typeof vp === 'object' ? vp.image || vp.url : vp;
    if (!img || builtHeroSlides.some((s) => s.image === img)) return;
    const label = getPhotoLabel(vp, i);
    builtHeroSlides.push({
      id: `venue-${i}`,
      image: img,
      badge: label,
      title: label,
      category: 'venue',
      tag: label,
      desc: currentPlace?.name || '',
    });
  });

  // 3. Foto Lembar Buku Menu Fisik (Hanya menu fisik, bukan daftar item menu rekomendasi)
  rawMenuImages.forEach((bm, i) => {
    const img = typeof bm === 'object' ? bm.image || bm.url : bm;
    if (!img || builtHeroSlides.some((s) => s.image === img)) return;
    builtHeroSlides.push({
      id: `menu-book-${i}`,
      image: img,
      badge: 'Buku Menu',
      title: `Buku Menu Fisik #${i + 1}`,
      category: 'physical_menu',
      tag: 'Buku Menu',
      desc: `Dokumentasi buku menu fisik ${currentPlace?.name || ''}`,
    });
  });

  if (builtHeroSlides.length === 0) {
    builtHeroSlides.push({
      id: 'default',
      image: DEFAULT_SLIDES[0].image,
      badge: 'Area Indoor',
      title: 'Area Indoor',
      category: 'venue',
      tag: 'Area Indoor',
      desc: '',
    });
  }

  // Slides untuk hero gallery carousel dan preview di atas (Area & Buku Menu Fisik saja)
  const dynamicSlides = builtHeroSlides;

  const handleWriteReview = useCallback(() => {
    setActiveTab('ulasan');
    requestAnimationFrame(() => {
      setTimeout(() => {
        const el = document.getElementById('detail-review-form');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const targetInput = el.querySelector('textarea, button');
          targetInput?.focus?.({ preventScroll: true });
        }
      }, 60);
    });
  }, []);

  // Seluruh slides untuk modal Lightbox (Area, Buku Menu, Item Menu, Foto Ulasan)
  const allSlides = [...builtHeroSlides];
  rawMenuItems.forEach((m, i) => {
    if (!m || !m.image || typeof m.image !== 'string' || !m.image.trim()) return;
    if (allSlides.some((s) => s.image === m.image)) return;
    allSlides.push({
      id: `menu-${m.id || i}`,
      image: m.image,
      badge: 'Daftar Menu',
      title: m.name || `Menu Rekomendasi #${i + 1}`,
      category: 'menu',
      tag: 'Daftar Menu',
      price: m.price || '',
      desc: m.desc || 'Menu pilihan tempat ini',
    });
  });

  reviewsList.forEach((rev, revIdx) => {
    if (!Array.isArray(rev?.photoUrls)) return;
    rev.photoUrls.forEach((photoUrl, photoIdx) => {
      if (!photoUrl || typeof photoUrl !== 'string' || !photoUrl.trim()) return;
      if (allSlides.some((s) => s.image === photoUrl)) return;
      allSlides.push({
        id: `review-${rev.id || revIdx}-${photoIdx}`,
        image: photoUrl,
        badge: 'Foto Ulasan',
        title: `Foto dari ${rev.author || 'Pengguna pNongki'}`,
        category: 'review',
        tag: 'Foto Ulasan',
        desc: rev.reviewText || rev.text || '',
        reviewMeta: {
          author: rev.author || 'Mahasiswa',
          initials: rev.initials || 'M',
          avatarUrl: rev.avatarUrl || null,
          campus: rev.campus || rev.role || 'Mahasiswa Pengguna pNongki',
          score: Number(rev.score ?? rev.rating) || 5,
          text: rev.reviewText || rev.text || '',
          createdAt: rev.createdAt || null,
        },
      });
    });
  });

  const handlePrevSlide = () => {
    setCurrentSlideIndex((prev) => (prev === 0 ? dynamicSlides.length - 1 : prev - 1));
  };

  const handleNextSlide = () => {
    setCurrentSlideIndex((prev) => (prev === dynamicSlides.length - 1 ? 0 : prev + 1));
  };

  const openLightboxSingle = (index = 0) => {
    setLightboxMode('single');
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const openLightboxAlbum = () => {
    setLightboxMode('album');
    setLightboxIndex(0);
    setLightboxOpen(true);
  };

  const openLightboxWithIndex = (index) => {
    openLightboxSingle(index);
  };

  const openLightboxWithImage = (targetImage) => {
    if (!targetImage) return;
    const foundIdx = allSlides.findIndex((s) => s.image === targetImage);
    openLightboxSingle(foundIdx !== -1 ? foundIdx : 0);
  };

  const showToast = useCallback((msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (place) {
      setDetailPlace((prev) =>
        prev && String(prev.id) === String(place.id) ? { ...place, ...prev } : place,
      );
    }
  }, [place]);

  useEffect(() => {
    if (!targetPlaceId) {
      setDetailLoading(false);
      return;
    }

    const controller = new AbortController();
    let isMounted = true;
    setDetailLoading(true);
    setDetailError(null);
    setDetailNotFound(false);

    api
      .getPlaceById(targetPlaceId, {
        lat: userLocation?.latitude,
        lng: userLocation?.longitude,
        signal: controller.signal,
      })
      .then((fetched) => {
        if (!isMounted) return;
        setDetailPlace(fetched);
        setDetailError(null);
        setDetailNotFound(false);
      })
      .catch((err) => {
        if (!isMounted || err?.name === 'AbortError') return;
        if (err?.status === 404) {
          setDetailNotFound(true);
          setDetailPlace(null);
          return;
        }
        setDetailError(err?.message || 'Gagal memuat detail tempat dari server.');
      })
      .finally(() => {
        if (isMounted) setDetailLoading(false);
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [targetPlaceId, userLocation?.latitude, userLocation?.longitude, detailFetchTick]);

  const loadPlaceReviews = useCallback(async (placeId, signal) => {
    if (!placeId) return;
    setReviewsLoaded(false);
    setReviewsLoading(true);
    setReviewsError(null);
    try {
      const revs = await api.getPlaceReviews(placeId, { signal });
      if (Array.isArray(revs)) {
        setReviewsList(revs);
        setReviewsLoaded(true);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setReviewsError(err?.message || 'Gagal memuat ulasan tempat.');
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  useEffect(() => {
    const activeId = currentPlace?.id || targetPlaceId;
    if (!activeId) return;
    const controller = new AbortController();
    loadPlaceReviews(activeId, controller.signal);
    return () => controller.abort();
  }, [currentPlace?.id, targetPlaceId, loadPlaceReviews]);

  useEffect(() => {
    if (!currentUserId) {
      setMyReview(null);
      return;
    }
    const foundUserRev = reviewsList.find((r) => r.userId === currentUserId) || null;
    setMyReview(foundUserRev);
    if (foundUserRev) {
      setEditReviewScore(Number(foundUserRev.score || foundUserRev.rating || 5));
      setEditReviewText(foundUserRev.text || foundUserRev.reviewText || '');
    }
  }, [reviewsList, currentUserId]);

  const handleRequestGpsForMap = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Browser tidak mendukung akses lokasi GPS.');
      return;
    }
    setIsLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextLoc = buildLocationFromCoords(
          position.coords.latitude,
          position.coords.longitude,
          'gps',
          position.coords.accuracy,
        );
        setUserLocation(nextLoc);
        setIsLocatingGps(false);
        showToast('Posisi GPS diperbarui pada peta.');
      },
      () => {
        setIsLocatingGps(false);
        showToast('Tidak dapat mengakses GPS. Izinkan akses lokasi di browser.');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    );
  };

  const handleConfirmBooking = async () => {
    if (!currentPlace?.id) return;
    const code = `PNK-${Math.floor(100000 + Math.random() * 900000)}`;
    setBookingCode(code);
    setBookingSuccess(true);
    try {
      await api.createReservation(currentPlace.id, {
        userId: currentUserId,
        bookingCode: code,
        guestName: currentUserName,
        phone: currentUser?.phone || '',
        campus: currentUser?.campus || '',
        date: bookingDate,
        time: bookingTime,
        guestsCount: bookingGuestCount,
        seatingArea: bookingSeating,
      });
      showToast('Reservasi meja berhasil dikonfirmasi dan tersimpan.');
    } catch (err) {
      console.warn('Gagal simpan reservasi ke server:', err);
      showToast('Reservasi meja berhasil dikonfirmasi.');
    }
  };

  const applyReviewResponse = (result) => {
    const saved = result?.review;
    if (saved) {
      setReviewsList((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
      setMyReview(saved);
      setEditReviewScore(Number(saved.score || saved.rating || 5));
      setEditReviewText(saved.text || saved.reviewText || '');
    }
    if (result?.placeRating && currentPlace?.id) {
      const updatedFields = {
        id: currentPlace.id,
        rating: result.placeRating.rating,
        reviewCount: result.placeRating.reviewCount,
        reviewsCount: result.placeRating.reviewCount,
        review_count: result.placeRating.reviewCount,
      };
      setDetailPlace((prev) => (prev ? { ...prev, ...updatedFields } : prev));
      onPlaceUpdated?.(updatedFields);
    }
    if (result?.gamification && auth.updateUserData) {
      auth.updateUserData({
        xpPoints: result.gamification.xpPoints,
        pointsBalance: result.gamification.pointsBalance,
        badgeId: result.gamification.badgeId,
        badge: result.gamification.badge,
      });
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!currentUserId) {
      onNavigate?.('login', {
        notice: 'Silakan masuk untuk mengirim ulasan dan memperoleh +20 XP.',
      });
      return;
    }

    const trimmed = reviewInputText.trim();
    if (trimmed.length < 3 || !currentPlace?.id) {
      setReviewFormError('Tulis ulasan minimal 3 karakter sebelum mengirim.');
      showToast('Tulis ulasan minimal 3 karakter terlebih dahulu.');
      return;
    }

    setReviewFormError('');
    setReviewSubmitting(true);
    try {
      const result = await api.upsertPlaceReview(currentPlace.id, {
        score: userRating,
        reviewText: trimmed,
        method: 'POST',
      });
      applyReviewResponse(result);
      setReviewInputText('');
      if (result?.gamification?.xpAwarded > 0) {
        showToast(
          `+${result.gamification.xpAwarded} XP & +${result.gamification.pointsAwarded} Poin Hadiah! Ulasan kamu tersimpan.`,
        );
      } else {
        showToast('Ulasan kamu berhasil diperbarui.');
      }
    } catch (err) {
      const msg = err?.message || 'Gagal mengirim ulasan. Silakan coba lagi.';
      setReviewFormError(msg);
      showToast(msg);
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleDeleteMyReview = async () => {
    if (!currentPlace?.id || !currentUserId) return;
    setReviewSubmitting(true);
    try {
      const res = await api.deleteMyPlaceReview(currentPlace.id);
      setReviewsList((prev) => prev.filter((r) => r.userId !== currentUserId));
      setMyReview(null);
      setEditingMyReview(false);
      if (res?.placeRating) {
        const updatedFields = {
          id: currentPlace.id,
          rating: res.placeRating.rating,
          reviewCount: res.placeRating.reviewCount,
          reviewsCount: res.placeRating.reviewCount,
          review_count: res.placeRating.reviewCount,
        };
        setDetailPlace((prev) => (prev ? { ...prev, ...updatedFields } : prev));
        onPlaceUpdated?.(updatedFields);
      }
      showToast('Ulasan Anda telah dihapus.');
    } catch (err) {
      showToast(err?.message || 'Gagal menghapus ulasan.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleSaveEditReview = async () => {
    const trimmed = editReviewText.trim();
    if (trimmed.length < 3 || !currentPlace?.id) {
      showToast('Teks ulasan minimal 3 karakter.');
      return;
    }
    setReviewSubmitting(true);
    try {
      const result = await api.upsertPlaceReview(currentPlace.id, {
        score: editReviewScore,
        reviewText: trimmed,
        method: 'PUT',
      });
      applyReviewResponse(result);
      setEditingMyReview(false);
      showToast('Ulasan Anda berhasil diperbarui.');
    } catch (err) {
      showToast(err?.message || 'Gagal memperbarui ulasan.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const effectiveLoading = (isLoading || detailLoading) && !currentPlace;
  const effectiveError = !currentPlace && !detailNotFound ? (detailError || loadError) : null;

  // Safe checks for Early Returns
  if (effectiveLoading) {
    return (
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-6 w-40 bg-gray-200 rounded-lg" />
          <div className="h-72 sm:h-96 bg-gray-200 rounded-3xl" />
          <div className="space-y-3">
            <div className="h-8 w-2/3 bg-gray-200 rounded-xl" />
            <div className="h-4 w-1/3 bg-gray-200 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4">
            <div className="lg:col-span-2 h-72 bg-gray-200 rounded-2xl" />
            <div className="h-72 bg-gray-200 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (effectiveError) {
    return (
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-20 flex flex-col items-center justify-center text-center min-h-[50vh]">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
          <span className="material-symbols-outlined text-[36px]" aria-hidden="true">wifi_off</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-on-surface mb-2">
          Gagal Memuat Detail Tempat
        </h1>
        <p className="text-sm text-charcoal-subtle max-w-md mb-6 font-medium">
          {effectiveError}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setDetailFetchTick((t) => t + 1);
              onRetry?.();
            }}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-primary-container text-on-primary-fixed text-sm font-bold shadow-xs hover:bg-accent-hover transition-all active:scale-95 cursor-pointer flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
            <span>Coba Lagi</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('beranda')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl border border-outline/30 text-on-surface text-sm font-bold hover:bg-surface-container-low transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  if (detailNotFound || !currentPlace) {
    return (
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-20 flex flex-col items-center justify-center text-center min-h-[50vh]">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
          <span className="material-symbols-outlined text-[36px]">search_off</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-on-surface mb-2">
          Tempat Tidak Ditemukan
        </h2>
        <p className="text-sm text-charcoal-subtle max-w-md mb-6 font-medium">
          Data tempat yang Anda cari belum tersedia atau telah dihapus.
        </p>
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('explore')}
          className="px-6 py-2.5 rounded-xl bg-primary-container text-on-surface text-sm font-bold hover:bg-accent-hover transition-all cursor-pointer"
        >
          Jelajahi Tempat Lain
        </button>
      </div>
    );
  }

  const placeMenuItems =
    Array.isArray(currentPlace.menus) && currentPlace.menus.length > 0
      ? currentPlace.menus.map((item, idx) => ({
          id: item.id || idx + 1,
          name: item.name || 'Menu Pilihan',
          category: item.category || 'all',
          price: item.price || '',
          desc: item.desc || '',
          tag: item.tag || null,
          tagType: item.tagType || 'primary',
          image: item.image || '',
        }))
      : [];

  const filteredMenuItems =
    selectedMenuCategory === 'all'
      ? placeMenuItems
      : placeMenuItems.filter((item) => item.category === selectedMenuCategory);

  const dynamicMenuBookPhotos =
    Array.isArray(currentPlace.menu_images) && currentPlace.menu_images.length > 0
      ? currentPlace.menu_images.map((imgUrl, i) => ({
          id: i + 1,
          title: `Lembar Menu #${i + 1}`,
          caption: currentPlace.name,
          sub: 'Dokumentasi buku menu fisik',
          image: typeof imgUrl === 'object' ? imgUrl.image || imgUrl.url : imgUrl,
        }))
      : [];

  const filteredReviews =
    selectedStarFilter === 'all'
      ? reviewsList
      : selectedStarFilter === '3'
      ? reviewsList.filter((rev) => Math.round(Number(rev.rating || rev.score)) <= 3)
      : reviewsList.filter(
          (rev) => Math.round(Number(rev.rating || rev.score)) === Number(selectedStarFilter),
        );

  const computedDistanceKm =
    currentPlace.distanceKm !== undefined &&
    currentPlace.distanceKm !== null &&
    Number.isFinite(Number(currentPlace.distanceKm))
      ? Number(currentPlace.distanceKm)
      : calculateHaversineKm(
          userLocation?.latitude,
          userLocation?.longitude,
          currentPlace.latitude,
          currentPlace.longitude,
        );

  const transitInfo = getTransitGuide(currentPlace, currentCity);
  const currentTransitRoute = transitInfo ? (transitInfo[activeTransitMode] || transitInfo.angkot) : null;

  const handleCopyTransitRoute = (modeInfo) => {
    if (!modeInfo || !transitInfo) return;
    const textToCopy = `Panduan Rute Transportasi Umum ke ${currentPlace.name}:
Titik Awal: ${transitInfo.userOrigin}
Tujuan: ${currentPlace.name} (${currentPlace.address || ''})

Mode: ${modeInfo.type} (${modeInfo.code})
1. Jalan Kaki: ${modeInfo.walkToPickup} menuju ${modeInfo.pickupPoint}
2. Naik: ${modeInfo.code}
   - Ciri: ${modeInfo.color || '-'}
   - Instruksi: ${modeInfo.instruction}
   - Estimasi Tarif: ${modeInfo.fare}
   - Estimasi Waktu: ${modeInfo.duration}
3. Titik Turun: ${modeInfo.dropPoint}
   - Tips: ${modeInfo.dropTips}
4. Jalan Kaki: ${modeInfo.walkToDest} tiba di tujuan

Estimasi Total: ${modeInfo.duration} | ${modeInfo.fare}`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy);
    }
    showToast('Panduan rute transportasi umum disalin ke papan klip.');
  };

  const handleCopyAddress = () => {
    const addr = currentPlace.address || '';
    if (addr && navigator.clipboard) {
      navigator.clipboard.writeText(addr);
    }
    showToast('Alamat lengkap tersalin ke papan klip.');
  };

  const effectiveReviewCount = reviewsLoaded
    ? reviewsList.length
    : Number(currentPlace.reviewCount || 0);
  const effectiveRating = reviewsLoaded
    ? reviewsList.length > 0
      ? reviewsList.reduce(
          (acc, rev) => acc + (Number(rev.score ?? rev.rating) || 0),
          0,
        ) / reviewsList.length
      : 0
    : effectiveReviewCount > 0
    ? Number(currentPlace.rating || 0)
    : 0;

  return (
    <div className="w-full bg-surface min-h-screen text-on-surface antialiased flex flex-col selection:bg-primary-container selection:text-on-primary-fixed">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200 border border-white/10">
          <span className="material-symbols-outlined text-primary-container text-[20px]">check_circle</span>
          <span className="text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      <div className="max-w-[1280px] w-full mx-auto px-4 md:px-8 lg:px-12 py-4 md:py-7 flex flex-col gap-4 md:gap-6">
        <DetailBreadcrumb
          currentPlace={currentPlace}
          isFavorite={isFavorite}
          onNavigate={onNavigate}
          onBack={onBack}
          onToggleFavorite={onToggleFavorite}
          onWriteReview={handleWriteReview}
          showToast={showToast}
        />

        <DetailHeader
          currentPlace={currentPlace}
          isPartner={isPartner}
          isFavorite={isFavorite}
          currentCity={currentCity}
          rating={effectiveRating}
          reviewCount={effectiveReviewCount}
          setActiveTab={setActiveTab}
          onWriteReview={handleWriteReview}
          onToggleFavorite={onToggleFavorite}
          showToast={showToast}
        />

        <DetailHeroGallery
          dynamicSlides={dynamicSlides}
          allSlides={allSlides}
          currentSlideIndex={currentSlideIndex}
          handlePrevSlide={handlePrevSlide}
          handleNextSlide={handleNextSlide}
          openLightboxSingle={openLightboxSingle}
          openLightboxAlbum={openLightboxAlbum}
          openLightboxWithIndex={openLightboxWithIndex}
          openLightboxWithImage={openLightboxWithImage}
        />

        <DetailNavTabs
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          reviewCount={effectiveReviewCount}
        />

        <div className="w-full">
          {activeTab === 'fasilitas' && (
            <DetailOverviewTab
              currentPlace={currentPlace}
              isPartner={isPartner}
              bookingSuccess={bookingSuccess}
              setBookingSuccess={setBookingSuccess}
              bookingGuestCount={bookingGuestCount}
              setBookingGuestCount={setBookingGuestCount}
              bookingDate={bookingDate}
              setBookingDate={setBookingDate}
              bookingTime={bookingTime}
              setBookingTime={setBookingTime}
              bookingSeating={bookingSeating}
              setBookingSeating={setBookingSeating}
              bookingCode={bookingCode}
              setBookingCode={setBookingCode}
              onConfirmBooking={handleConfirmBooking}
              showToast={showToast}
            />
          )}

          {activeTab === 'menu' && (
            <DetailMenuTab
              currentPlace={currentPlace}
              selectedMenuCategory={selectedMenuCategory}
              setSelectedMenuCategory={setSelectedMenuCategory}
              menuPage={menuPage}
              setMenuPage={setMenuPage}
              filteredMenuItems={filteredMenuItems}
              dynamicMenuBookPhotos={dynamicMenuBookPhotos}
              openLightboxWithIndex={openLightboxWithIndex}
              openLightboxWithImage={openLightboxWithImage}
            />
          )}

          {activeTab === 'ulasan' && (
            <DetailReviewsTab
              currentUser={currentUser}
              onNavigate={onNavigate}
              reviews={reviewsList}
              filteredReviews={filteredReviews}
              reviewsLoading={reviewsLoading}
              reviewsError={reviewsError}
              onRetryReviews={() => loadPlaceReviews(currentPlace?.id)}
              selectedStarFilter={selectedStarFilter}
              setSelectedStarFilter={setSelectedStarFilter}
              handleReviewSubmit={handleReviewSubmit}
              userRating={userRating}
              setUserRating={setUserRating}
              reviewInputText={reviewInputText}
              setReviewInputText={setReviewInputText}
              reviewSubmitting={reviewSubmitting}
              reviewFormError={reviewFormError}
              myReview={myReview}
              editingMyReview={editingMyReview}
              setEditingMyReview={setEditingMyReview}
              editReviewScore={editReviewScore}
              setEditReviewScore={setEditReviewScore}
              editReviewText={editReviewText}
              setEditReviewText={setEditReviewText}
              handleDeleteMyReview={handleDeleteMyReview}
              handleSaveEditReview={handleSaveEditReview}
            />
          )}

          {activeTab === 'lokasi' && (
            <DetailTransitTab
              currentPlace={currentPlace}
              userLocation={userLocation}
              distanceKm={computedDistanceKm}
              onRequestGps={handleRequestGpsForMap}
              isLocatingGps={isLocatingGps}
              handleCopyAddress={handleCopyAddress}
              currentTransitRoute={currentTransitRoute}
              transitInfo={transitInfo}
              handleCopyTransitRoute={handleCopyTransitRoute}
              activeTransitMode={activeTransitMode}
              setActiveTransitMode={setActiveTransitMode}
            />
          )}
        </div>
      </div>

      <DetailLightboxModal
        isOpen={lightboxOpen}
        initialMode={lightboxMode}
        onClose={() => setLightboxOpen(false)}
        slides={allSlides}
        currentIndex={lightboxIndex}
        setCurrentIndex={setLightboxIndex}
        place={currentPlace}
        rating={effectiveRating}
        reviewCount={effectiveReviewCount}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        showToast={showToast}
      />
    </div>
  );
}
