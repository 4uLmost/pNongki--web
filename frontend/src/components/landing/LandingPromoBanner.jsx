import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';

const DEFAULT_HEADLINE = 'Rekomendasi pilihan dari pNongki';
const DEFAULT_SUBTITLE = 'Temukan spot nongkrong, ngopi, dan nugas terbaik di sekitarmu.';
const ROTATION_INTERVAL_MS = 5000;

function isSafeHttpUrl(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function readAdminCuratedIds() {
  try {
    const raw = localStorage.getItem('pnongki_admin_curated_popular');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function formatCategoryLabel(rawCategory) {
  if (!rawCategory) return '';
  return String(rawCategory)
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatAreaLabel(place) {
  const rawArea = String(place.location || place.city || '').trim();
  const cleaned = rawArea.replace(/^\d+(?:[.,]\d+)?\s*km dari Anda\s*•\s*/i, '').trim();
  return cleaned || String(place.city || '').trim();
}

function buildPlaceSubtitle(place) {
  const category = formatCategoryLabel(place.category);
  const area = formatAreaLabel(place);
  const header = [category, area ? `di ${area}` : ''].filter(Boolean).join(' ');
  const highlights = (place.facilities || place.badges || []).filter(Boolean).slice(0, 2);
  if (header && highlights.length > 0) {
    return `${header} — ${highlights.join(', ')}.`;
  }
  if (header) {
    return `${header} yang nyaman untuk beraktivitas.`;
  }
  return DEFAULT_SUBTITLE;
}

function buildBannerSlides(banners, places) {
  if (banners.length > 0) {
    return banners.map((banner) => {
      const matchedPlace = places.find(
        (p) => p && String(p.id) === String(banner.placeId),
      );
      const imageUrl =
        banner.bannerUrl ||
        matchedPlace?.imageUrl ||
        matchedPlace?.image ||
        matchedPlace?.cover_image_url ||
        '';
      const placeName =
        banner.placeName || matchedPlace?.shortName || matchedPlace?.name || 'Spot Pilihan';
      const targetUrl = isSafeHttpUrl(banner.targetUrl) ? banner.targetUrl.trim() : null;
      return {
        id: `promo-${banner.id}`,
        imageUrl,
        placeName,
        title: banner.title || placeName,
        subtitle:
          banner.subtitle ||
          (matchedPlace ? buildPlaceSubtitle(matchedPlace) : DEFAULT_SUBTITLE),
        targetUrl,
        place:
          matchedPlace ||
          (banner.placeId ? { id: banner.placeId, name: placeName } : null),
      };
    });
  }

  const validPlaces = places.filter(
    (p) => p && (p.imageUrl || p.image || p.cover_image_url),
  );
  if (validPlaces.length === 0) return [];

  const curatedIds = readAdminCuratedIds();
  const curatedPlaces = curatedIds
    .map((id) => validPlaces.find((p) => String(p.id) === id))
    .filter(Boolean);

  const remaining = [...validPlaces]
    .filter((p) => !curatedPlaces.some((c) => String(c.id) === String(p.id)))
    .sort((a, b) => {
      const partnerDiff = Number(Boolean(b.is_partner)) - Number(Boolean(a.is_partner));
      if (partnerDiff !== 0) return partnerDiff;
      const featuredDiff =
        Number(Boolean(b.is_curated_popular || b.is_featured || b.is_popular)) -
        Number(Boolean(a.is_curated_popular || a.is_featured || a.is_popular));
      if (featuredDiff !== 0) return featuredDiff;
      return (Number(b.rating) || 0) - (Number(a.rating) || 0);
    });

  return [...curatedPlaces, ...remaining].slice(0, 5).map((place) => ({
    id: `place-${place.id}`,
    imageUrl: place.imageUrl || place.image || place.cover_image_url,
    placeName: place.shortName || place.name || 'Spot Pilihan',
    title: place.name || 'Spot Pilihan',
    subtitle: buildPlaceSubtitle(place),
    targetUrl: null,
    place,
  }));
}

export default function LandingPromoBanner({
  places = [],
  onSelectPlace,
  onNavigate,
}) {
  const [banners, setBanners] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasRotated, setHasRotated] = useState(false);
  const [isPaused, setIsPaused] = useState(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [failedImages, setFailedImages] = useState(() => new Set());

  useEffect(() => {
    const controller = new AbortController();
    api
      .getActivePromotions({ signal: controller.signal })
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setBanners(list);
          setActiveIndex(0);
        } else {
          setBanners([]);
        }
      })
      .catch(() => {
        setBanners([]);
      });

    return () => controller.abort();
  }, []);

  const slides = useMemo(() => buildBannerSlides(banners, places), [banners, places]);

  useEffect(() => {
    if (slides.length === 0 || isPaused || isHoverPaused) return;
    if (slides.length === 1 && hasRotated) return;

    const timer = window.setInterval(() => {
      setHasRotated(true);
      if (slides.length > 1) {
        setActiveIndex((prev) => (prev + 1) % slides.length);
      }
    }, ROTATION_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [slides.length, isPaused, isHoverPaused, hasRotated]);

  if (slides.length === 0) {
    return null;
  }

  const safeIndex = activeIndex % slides.length;
  const activeSlide = slides[safeIndex];
  const hasImageError = !activeSlide.imageUrl || failedImages.has(activeSlide.id);

  const showDefaultIntro = !hasRotated;
  const displayTitle = showDefaultIntro ? DEFAULT_HEADLINE : activeSlide.title;
  const displaySubtitle = showDefaultIntro ? DEFAULT_SUBTITLE : activeSlide.subtitle;
  const ctaLabel = activeSlide.place
    ? 'Lihat Tempat'
    : activeSlide.targetUrl
    ? 'Kunjungi Tempat'
    : 'Jelajahi Spot';

  const handleOpenSlide = () => {
    if (activeSlide.place && onSelectPlace) {
      onSelectPlace(activeSlide.place);
      return;
    }
    if (activeSlide.targetUrl) {
      window.open(activeSlide.targetUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (onNavigate) {
      onNavigate('explore');
    }
  };

  return (
    <section
      aria-label="Rekomendasi Pilihan pNongki"
      className="max-w-[1280px] mx-auto px-4 md:px-8 lg:px-12 pb-12 w-full"
    >
      <div
        onMouseEnter={() => setIsHoverPaused(true)}
        onMouseLeave={() => setIsHoverPaused(false)}
        className="relative bg-primary-container text-on-surface rounded-3xl p-5 sm:p-6 md:p-8 shadow-xs border border-primary/15 overflow-hidden"
      >
        <div className="grid grid-cols-1 md:grid-cols-[1.08fr_1px_1fr] items-center gap-6 md:gap-8">
          <button
            type="button"
            onClick={handleOpenSlide}
            aria-label={`Lihat detail ${activeSlide.placeName}`}
            className="relative w-full aspect-[16/10] sm:aspect-[16/11] md:aspect-[4/3] max-h-[340px] rounded-2xl overflow-hidden bg-surface-container-low shadow-sm group text-left block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
          >
            {!hasImageError ? (
              <img
                key={activeSlide.id}
                src={activeSlide.imageUrl}
                alt={activeSlide.placeName}
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                onError={() =>
                  setFailedImages((prev) => new Set(prev).add(activeSlide.id))
                }
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-charcoal-subtle gap-2">
                <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
                  storefront
                </span>
                <span className="text-xs font-semibold">{activeSlide.placeName}</span>
              </div>
            )}

            <span className="absolute bottom-3.5 left-3.5 z-10 inline-flex items-center px-4 py-1.5 rounded-full bg-primary-container text-on-primary-fixed group-hover:bg-accent-hover text-xs sm:text-sm font-bold shadow-md transition-colors max-w-[calc(100%-1.75rem)] truncate">
              {activeSlide.placeName}
            </span>
          </button>

          <div
            className="hidden md:block w-px h-full min-h-[240px] bg-on-surface/20"
            aria-hidden="true"
          />

          <div className="flex flex-col items-center justify-center text-center px-2 sm:px-6 pb-8 md:pb-2">
            <h2 className="text-2xl sm:text-3xl lg:text-[2.2rem] font-extrabold text-on-surface leading-[1.12] tracking-tight max-w-[380px]">
              {displayTitle}
            </h2>

            {displaySubtitle && (
              <p className="mt-3 text-sm sm:text-[15px] text-on-surface/85 font-medium leading-relaxed max-w-[360px]">
                {displaySubtitle}
              </p>
            )}

            <button
              type="button"
              onClick={handleOpenSlide}
              className="mt-6 min-h-11 px-7 py-2.5 rounded-full bg-inverse-surface hover:bg-black text-inverse-on-surface text-sm font-bold inline-flex items-center justify-center transition-colors shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
            >
              {ctaLabel}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsPaused((prev) => !prev)}
          aria-pressed={isPaused}
          aria-label={
            isPaused
              ? 'Putar pergantian rekomendasi otomatis'
              : 'Jeda pergantian rekomendasi otomatis'
          }
          className="absolute bottom-2.5 right-2.5 sm:bottom-3.5 sm:right-3.5 w-11 h-11 rounded-full flex items-center justify-center text-on-surface hover:bg-on-surface/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
        >
          <span
            className="w-8 h-8 rounded-full border border-on-surface/60 flex items-center justify-center"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[16px]">
              {isPaused ? 'play_arrow' : 'pause'}
            </span>
          </span>
        </button>
      </div>
    </section>
  );
}
