import React, { Suspense, lazy, useState, useMemo, useEffect } from 'react';
import { useLocation } from '../context/useLocation';
import LandingHero from '../components/landing/LandingHero';
import LandingPromoBanner from '../components/landing/LandingPromoBanner';
import LandingPopularGrid from '../components/landing/LandingPopularGrid';
import LandingExploreMapBanner from '../components/landing/LandingExploreMapBanner';
import LandingPartnershipBanner from '../components/landing/LandingPartnershipBanner';
const ExploreSearchModal = lazy(() => import('../components/explore/ExploreSearchModal'));
const ExploreAiModal = lazy(() => import('../components/explore/ExploreAiModal'));

export default function LandingPage({
  places = [],
  isLoading = false,
  loadError = null,
  onRetry,
  favorites = [],
  onToggleFavorite,
  onSelectPlace,
  onNavigate,
}) {
  const { location: userLocation } = useLocation();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = (event) => setIsDesktop(event.matches);
    mq.addEventListener('change', handleViewportChange);
    return () => mq.removeEventListener('change', handleViewportChange);
  }, []);

  const popularPlaces = useMemo(() => {
    try {
      const savedAdminCurated = localStorage.getItem('pnongki_admin_curated_popular');
      if (savedAdminCurated) {
        const ids = JSON.parse(savedAdminCurated);
        if (Array.isArray(ids) && ids.length > 0) {
          const curated = ids
            .map((id) => places.find((p) => p && String(p.id) === String(id)))
            .filter(Boolean);
          if (curated.length > 0) {
            return curated.slice(0, 4);
          }
        }
      }
    } catch {}

    const manualFeatured = places.filter(
      (p) => p && (p.is_curated_popular || p.is_featured || p.is_popular)
    );
    if (manualFeatured.length >= 4) {
      return manualFeatured.slice(0, 4);
    }

    return [...places]
      .filter(Boolean)
      .sort((a, b) => {
        const ratingDiff = (Number(b.rating) || 0) - (Number(a.rating) || 0);
        if (ratingDiff !== 0) return ratingDiff;
        return (Number(b.reviewCount || b.review_count) || 0) - (Number(a.reviewCount || a.review_count) || 0);
      })
      .slice(0, 4);
  }, [places]);

  return (
    <div className="flex flex-col w-full">
      <LandingHero
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenAi={() => setIsAiOpen(true)}
      />

      <LandingPromoBanner
        places={places}
        onSelectPlace={onSelectPlace}
        onNavigate={onNavigate}
      />

      <LandingPopularGrid
        places={places}
        popularPlaces={popularPlaces}
        isLoading={isLoading}
        loadError={loadError}
        onRetry={onRetry}
        favorites={favorites}
        onToggleFavorite={onToggleFavorite}
        onSelectPlace={onSelectPlace}
        onNavigate={onNavigate}
      />

      <LandingExploreMapBanner
        places={places}
        placesCount={places.length}
        userLocation={userLocation}
        onNavigate={onNavigate}
      />

      <LandingPartnershipBanner onNavigate={onNavigate} />

      {isSearchOpen && (
        <Suspense fallback={null}>
          <ExploreSearchModal
            isOpen={isSearchOpen}
            onClose={() => setIsSearchOpen(false)}
            isDesktop={isDesktop}
            userLocation={userLocation}
            suggestedPlaces={places}
            onSubmitQuery={(nextQuery) => onNavigate('explore', { query: nextQuery })}
            onSelectPlace={onSelectPlace}
          />
        </Suspense>
      )}

      {isAiOpen && (
        <Suspense fallback={null}>
          <ExploreAiModal
            isOpen={isAiOpen}
            onClose={() => setIsAiOpen(false)}
            isDesktop={isDesktop}
            userLocation={userLocation}
            initialResult={aiResult}
            onResultReady={setAiResult}
            onSelectPlace={onSelectPlace}
            onShowOnMap={() => onNavigate('explore')}
          />
        </Suspense>
      )}
    </div>
  );
}
