import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { api } from '../lib/api';
import { useLocation } from '../context/useLocation';
import {
  isPlaceNew,
  isPlaceTrending,
  isPlacePartner,
  EXPLORE_STATE_KEY,
  getSavedExploreState,
} from '../components/explore/exploreData';
import ExploreSearchBar from '../components/explore/ExploreSearchBar';
import ExploreFilterSidebar from '../components/explore/ExploreFilterSidebar';
import ExplorePlaceCard from '../components/explore/ExplorePlaceCard';
import ExplorePagination from '../components/explore/ExplorePagination';
import ExploreViewModeToolbar from '../components/explore/ExploreViewModeToolbar';
import InteractiveSpotsMap from '../components/map/InteractiveSpotsMap';

export { isPlaceNew, isPlaceTrending, isPlacePartner };

const ITEMS_PER_PAGE = 6;
const VALID_VIEW_MODES = ['list', 'split', 'map'];

export default function ExplorePage({
  places = [],
  loadError: propLoadError = null,
  onRetry: propOnRetry,
  favorites = [],
  onToggleFavorite,
  onSelectPlace,
  currentCity,
  onOpenLocationModal,
  initialCategory = 'all',
  initialQuery = '',
}) {
  const { location: userLocation } = useLocation();
  const savedState = useMemo(() => getSavedExploreState(), []);
  const hasExplicitPropFilter = Boolean(initialQuery || (initialCategory && initialCategory !== 'all'));

  const [searchQuery, setSearchQuery] = useState(() => {
    if (initialQuery) return initialQuery;
    if (savedState && savedState.searchQuery !== undefined) return savedState.searchQuery;
    return '';
  });
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(() => {
    if (initialQuery) return initialQuery;
    if (savedState && savedState.searchQuery !== undefined) return savedState.searchQuery;
    return '';
  });

  const [selectedCategory, setSelectedCategory] = useState(() => {
    if (initialCategory && initialCategory !== 'all') return initialCategory;
    if (savedState && savedState.selectedCategory !== undefined) return savedState.selectedCategory;
    return 'all';
  });

  const [openNowOnly, setOpenNowOnly] = useState(() => {
    if (!hasExplicitPropFilter && savedState && savedState.openNowOnly !== undefined) {
      return Boolean(savedState.openNowOnly);
    }
    return false;
  });

  const [open24HoursOnly, setOpen24HoursOnly] = useState(() => {
    if (!hasExplicitPropFilter && savedState && savedState.open24HoursOnly !== undefined) {
      return Boolean(savedState.open24HoursOnly);
    }
    return false;
  });

  const [selectedFacilities, setSelectedFacilities] = useState(() => {
    if (!hasExplicitPropFilter && savedState && Array.isArray(savedState.selectedFacilities)) {
      return savedState.selectedFacilities;
    }
    return [];
  });

  const [minRating, setMinRating] = useState(() => {
    if (!hasExplicitPropFilter && savedState && savedState.minRating !== undefined) {
      return savedState.minRating;
    }
    return 'all';
  });

  const [maxDistance, setMaxDistance] = useState(() => {
    if (!hasExplicitPropFilter && savedState && typeof savedState.maxDistance === 'number') {
      return savedState.maxDistance;
    }
    return 25;
  });

  const [currentPageNum, setCurrentPageNum] = useState(() => {
    if (!hasExplicitPropFilter && savedState && typeof savedState.currentPageNum === 'number' && savedState.currentPageNum > 0) {
      return savedState.currentPageNum;
    }
    return 1;
  });

  const [paginatedPlaces, setPaginatedPlaces] = useState([]);
  const [catalogMeta, setCatalogMeta] = useState({
    page: 1,
    limit: ITEMS_PER_PAGE,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(propLoadError || null);
  const [reloadTick, setReloadTick] = useState(0);

  const [viewMode, setViewMode] = useState(() => {
    if (savedState && VALID_VIEW_MODES.includes(savedState.viewMode)) {
      return savedState.viewMode;
    }
    if (typeof window !== 'undefined' && window.innerWidth >= 1280) {
      return 'split';
    }
    return 'list';
  });
  const [mapPlaces, setMapPlaces] = useState([]);
  const [isMapLoading, setIsMapLoading] = useState(false);
  const [hoveredPlaceId, setHoveredPlaceId] = useState(null);

  const prevInitialQuery = useRef(initialQuery);
  const prevInitialCategory = useRef(initialCategory);

  useEffect(() => {
    if (prevInitialQuery.current !== initialQuery) {
      prevInitialQuery.current = initialQuery;
      setSearchQuery(initialQuery || '');
      setDebouncedSearchQuery(initialQuery || '');
      setCurrentPageNum(1);
    }
  }, [initialQuery]);

  useEffect(() => {
    if (prevInitialCategory.current !== initialCategory) {
      prevInitialCategory.current = initialCategory;
      setSelectedCategory(initialCategory || 'all');
      setCurrentPageNum(1);
    }
  }, [initialCategory]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchQueryChange = useCallback((value) => {
    setSearchQuery(value);
    setCurrentPageNum(1);
  }, []);

  const handleCategoryChange = useCallback((categoryId) => {
    setSelectedCategory(categoryId);
    setCurrentPageNum(1);
  }, []);

  const handleOpenNowChange = useCallback((checked) => {
    setOpenNowOnly(checked);
    setCurrentPageNum(1);
  }, []);

  const handleOpen24HoursChange = useCallback((checked) => {
    setOpen24HoursOnly(checked);
    setCurrentPageNum(1);
  }, []);

  const handleMinRatingChange = useCallback((ratingValue) => {
    setMinRating(ratingValue);
    setCurrentPageNum(1);
  }, []);

  const handleMaxDistanceChange = useCallback((distanceValue) => {
    setMaxDistance(distanceValue);
    setCurrentPageNum(1);
  }, []);

  const toggleFacility = useCallback((facility) => {
    setSelectedFacilities((prev) =>
      prev.includes(facility) ? prev.filter((f) => f !== facility) : [...prev, facility],
    );
    setCurrentPageNum(1);
  }, []);

  const prevLocationCoords = useRef(`${userLocation.latitude},${userLocation.longitude}`);
  useEffect(() => {
    const nextCoords = `${userLocation.latitude},${userLocation.longitude}`;
    if (prevLocationCoords.current !== nextCoords) {
      prevLocationCoords.current = nextCoords;
      setCurrentPageNum(1);
    }
  }, [userLocation.latitude, userLocation.longitude]);

  const activeQuery =
    debouncedSearchQuery.trim().length >= 2 ? debouncedSearchQuery.trim() : '';

  const sortMode = useMemo(() => {
    if (selectedCategory === 'baru-ditambahkan' || selectedCategory === 'baru') {
      return 'newest';
    }
    if (selectedCategory === 'trending') {
      return 'popular';
    }
    return 'distance';
  }, [selectedCategory]);

  useEffect(() => {
    const controller = new AbortController();
    let isCancelled = false;

    const loadCatalog = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const result = await api.getPlacesCatalog({
          page: currentPageNum,
          limit: ITEMS_PER_PAGE,
          query: activeQuery,
          category: selectedCategory,
          facilities: selectedFacilities,
          minRating: minRating !== 'all' ? Number(minRating) : undefined,
          openNow: openNowOnly ? true : undefined,
          open24Hours: open24HoursOnly ? true : undefined,
          lat: userLocation.latitude,
          lng: userLocation.longitude,
          radiusKm: maxDistance < 25 ? maxDistance : undefined,
          sort: sortMode,
          signal: controller.signal,
        });

        if (isCancelled) return;
        const meta = result.meta || {};
        if (meta.totalPages > 0 && currentPageNum > meta.totalPages) {
          setCurrentPageNum(1);
          return;
        }

        setPaginatedPlaces(Array.isArray(result.data) ? result.data : []);
        setCatalogMeta({
          page: meta.page || currentPageNum,
          limit: meta.limit || ITEMS_PER_PAGE,
          total: meta.total ?? 0,
          totalPages: meta.totalPages ?? 0,
          hasNextPage: Boolean(meta.hasNextPage),
          hasPrevPage: Boolean(meta.hasPrevPage),
        });
      } catch (err) {
        if (isCancelled || err.name === 'AbortError') return;
        console.warn('Gagal memuat katalog Explore dari backend:', err);
        setPaginatedPlaces([]);
        setLoadError(
          err.message ||
            'Gagal memuat daftar tempat dari server database. Silakan periksa koneksi internet Anda.',
        );
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadCatalog();

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [
    currentPageNum,
    activeQuery,
    selectedCategory,
    selectedFacilities,
    minRating,
    openNowOnly,
    open24HoursOnly,
    userLocation.latitude,
    userLocation.longitude,
    maxDistance,
    sortMode,
    reloadTick,
  ]);

  useEffect(() => {
    if (viewMode === 'list') return;

    const controller = new AbortController();
    let isCancelled = false;

    const loadMapSpots = async () => {
      setIsMapLoading(true);
      try {
        const result = await api.getPlacesCatalog({
          page: 1,
          limit: 100,
          query: activeQuery,
          category: selectedCategory,
          facilities: selectedFacilities,
          minRating: minRating !== 'all' ? Number(minRating) : undefined,
          openNow: openNowOnly ? true : undefined,
          open24Hours: open24HoursOnly ? true : undefined,
          lat: userLocation.latitude,
          lng: userLocation.longitude,
          radiusKm: maxDistance < 25 ? maxDistance : undefined,
          sort: sortMode,
          signal: controller.signal,
        });

        if (!isCancelled) {
          setMapPlaces(Array.isArray(result.data) ? result.data : []);
        }
      } catch (err) {
        if (isCancelled || err.name === 'AbortError') return;
        console.warn('Gagal memuat marker peta Explore:', err);
      } finally {
        if (!isCancelled) {
          setIsMapLoading(false);
        }
      }
    };

    loadMapSpots();

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [
    viewMode,
    activeQuery,
    selectedCategory,
    selectedFacilities,
    minRating,
    openNowOnly,
    open24HoursOnly,
    userLocation.latitude,
    userLocation.longitude,
    maxDistance,
    sortMode,
    reloadTick,
  ]);

  useEffect(() => {
    try {
      const stateToSave = {
        currentPageNum,
        searchQuery,
        selectedCategory,
        openNowOnly,
        open24HoursOnly,
        selectedFacilities,
        minRating,
        maxDistance,
        viewMode,
      };
      const existing = getSavedExploreState();
      if (existing && typeof existing.scrollY === 'number') {
        stateToSave.scrollY = existing.scrollY;
      }
      sessionStorage.setItem(EXPLORE_STATE_KEY, JSON.stringify(stateToSave));
    } catch {}
  }, [
    currentPageNum,
    searchQuery,
    selectedCategory,
    openNowOnly,
    open24HoursOnly,
    selectedFacilities,
    minRating,
    maxDistance,
    viewMode,
  ]);

  useEffect(() => {
    let scrollTimeout;
    const handleScrollPos = () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        try {
          const currentScroll = window.scrollY || document.documentElement.scrollTop || 0;
          const existing = getSavedExploreState();
          if (existing) {
            existing.scrollY = currentScroll;
            sessionStorage.setItem(EXPLORE_STATE_KEY, JSON.stringify(existing));
          }
        } catch {}
      }, 150);
    };

    window.addEventListener('scroll', handleScrollPos, { passive: true });
    return () => {
      clearTimeout(scrollTimeout);
      window.removeEventListener('scroll', handleScrollPos);
    };
  }, []);

  const hasRestoredScroll = useRef(false);

  useEffect(() => {
    if (hasRestoredScroll.current) return;
    const saved = getSavedExploreState();
    if (saved && typeof saved.scrollY === 'number' && saved.scrollY > 0) {
      if (!isLoading && paginatedPlaces.length > 0) {
        hasRestoredScroll.current = true;
        const timer = setTimeout(() => {
          window.scrollTo({
            top: saved.scrollY,
            behavior: 'instant' in window ? 'instant' : 'auto',
          });
        }, 60);
        return () => clearTimeout(timer);
      }
    }
  }, [isLoading, paginatedPlaces.length]);

  const handleSelectPlaceWithState = (place) => {
    try {
      const currentScroll = window.scrollY || document.documentElement.scrollTop || 0;
      sessionStorage.setItem(
        EXPLORE_STATE_KEY,
        JSON.stringify({
          currentPageNum,
          searchQuery,
          selectedCategory,
          openNowOnly,
          open24HoursOnly,
          selectedFacilities,
          minRating,
          maxDistance,
          viewMode,
          scrollY: currentScroll,
        }),
      );
    } catch {}
    if (onSelectPlace) {
      onSelectPlace(place);
    }
  };

  const handleRetry = () => {
    if (propOnRetry) propOnRetry();
    setReloadTick((prev) => prev + 1);
  };

  const { spotCategories, specialCategories } = useMemo(() => {
    const sourcePlaces =
      Array.isArray(places) && places.length > 0 ? places : paginatedPlaces;
    const counts = {
      all: sourcePlaces.length,
      'baru-ditambahkan': 0,
      trending: 0,
      partnership: 0,
      nugas: 0,
      nongkrong: 0,
      olahraga: 0,
      'fasilitas-umum': 0,
    };

    sourcePlaces.forEach((p) => {
      if (!p) return;
      const key = (p.categoryKey || p.category || '').toLowerCase();
      if (key.includes('nugas') || key.includes('co-working')) counts.nugas++;
      else if (key.includes('nongkrong') || key.includes('chill') || key.includes('kopi')) counts.nongkrong++;
      else if (key.includes('olahraga')) counts.olahraga++;
      else if (key.includes('fasilitas') || key.includes('publik')) counts['fasilitas-umum']++;

      if (isPlaceNew(p)) counts['baru-ditambahkan']++;
      if (isPlaceTrending(p)) counts.trending++;
      if (isPlacePartner(p)) counts.partnership++;
    });

    const spot = [
      { id: 'all', label: 'Semua Spot', icon: 'explore', count: counts.all },
      { id: 'nugas', label: 'Nugas & Kerja', icon: 'laptop_mac', count: counts.nugas },
      { id: 'nongkrong', label: 'Nongkrong & Chill', icon: 'local_cafe', count: counts.nongkrong },
      { id: 'olahraga', label: 'Olahraga & Aktivitas', icon: 'sports_tennis', count: counts.olahraga },
      { id: 'fasilitas-umum', label: 'Fasilitas Publik', icon: 'account_balance', count: counts['fasilitas-umum'] },
    ];

    const special = [
      { id: 'baru-ditambahkan', label: 'Baru Ditambahkan', icon: 'auto_awesome', count: counts['baru-ditambahkan'] },
      { id: 'trending', label: 'Trending', icon: 'local_fire_department', count: counts.trending },
      { id: 'partnership', label: 'Partnership', icon: 'handshake', count: counts.partnership },
    ];

    return { spotCategories: spot, specialCategories: special };
  }, [places, paginatedPlaces]);

  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  const isAnyFilterActive = useMemo(() => {
    return (
      Boolean(searchQuery.trim()) ||
      selectedCategory !== 'all' ||
      openNowOnly ||
      open24HoursOnly ||
      selectedFacilities.length > 0 ||
      minRating !== 'all' ||
      maxDistance < 25
    );
  }, [
    searchQuery,
    selectedCategory,
    openNowOnly,
    open24HoursOnly,
    selectedFacilities,
    minRating,
    maxDistance,
  ]);

  const performReset = () => {
    setSearchQuery('');
    setDebouncedSearchQuery('');
    setSelectedCategory('all');
    setOpenNowOnly(false);
    setOpen24HoursOnly(false);
    setSelectedFacilities([]);
    setMinRating('all');
    setMaxDistance(25);
    setCurrentPageNum(1);
    setIsResetConfirmOpen(false);
    try {
      sessionStorage.removeItem(EXPLORE_STATE_KEY);
    } catch {}
  };

  const handleRequestReset = () => {
    if (isAnyFilterActive) {
      setIsResetConfirmOpen(true);
    } else {
      performReset();
    }
  };

  const totalItems = catalogMeta.total;
  const totalPages = Math.max(1, catalogMeta.totalPages || 1);
  const safeCurrentPage = Math.min(Math.max(1, catalogMeta.page || currentPageNum), totalPages);
  const startIndex = totalItems === 0 ? 0 : (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = totalItems === 0 ? 0 : Math.min(startIndex + paginatedPlaces.length, totalItems);

  const activePageIds = useMemo(() => {
    if (viewMode !== 'split') return null;
    return new Set(paginatedPlaces.map((p) => String(p.id)));
  }, [viewMode, paginatedPlaces]);

  const effectiveMapPlaces = useMemo(() => {
    if (mapPlaces.length > 0 || isMapLoading || totalItems === 0) {
      return mapPlaces;
    }
    return paginatedPlaces;
  }, [mapPlaces, isMapLoading, totalItems, paginatedPlaces]);

  const leftSidebarRef = useRef(null);

  useEffect(() => {
    let lastScrollY = typeof window !== 'undefined' ? window.scrollY : 0;

    const handleScroll = () => {
      const sidebar = leftSidebarRef.current;
      if (!sidebar) return;

      if (window.innerWidth < 1024) {
        sidebar.style.position = '';
        sidebar.style.top = '';
        return;
      }

      const viewportHeight = window.innerHeight;
      const sidebarHeight = sidebar.offsetHeight;
      const topOffset = 156;
      const bottomMargin = 24;

      if (sidebarHeight + topOffset + bottomMargin <= viewportHeight) {
        sidebar.style.position = 'sticky';
        sidebar.style.top = `${topOffset}px`;
        return;
      }

      const scrollY = window.scrollY;
      const deltaY = scrollY - lastScrollY;
      lastScrollY = scrollY;

      if (scrollY <= 80) {
        sidebar.style.position = 'sticky';
        sidebar.style.top = `${topOffset}px`;
        return;
      }

      const maxTop = topOffset;
      const minTop = viewportHeight - sidebarHeight - bottomMargin;

      const computedStyle = window.getComputedStyle(sidebar);
      const currentTopVal = parseFloat(computedStyle.top) || topOffset;

      let newTop;
      if (deltaY > 0) {
        newTop = Math.max(minTop, Math.min(maxTop, currentTopVal - deltaY));
      } else {
        newTop = Math.min(maxTop, Math.max(minTop, currentTopVal - deltaY));
      }

      sidebar.style.position = 'sticky';
      sidebar.style.top = `${newTop}px`;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [paginatedPlaces, selectedCategory, selectedFacilities]);

  return (
    <div className="w-full flex-1 flex flex-col bg-surface antialiased selection:bg-primary-container selection:text-on-primary-fixed">
      <ExploreSearchBar
        searchQuery={searchQuery}
        setSearchQuery={handleSearchQueryChange}
        currentCity={currentCity || userLocation.label}
        onOpenLocationModal={onOpenLocationModal}
      />

      <section className="w-full flex-1 max-w-[1440px] mx-auto px-4 md:px-8 py-6 min-h-[calc(100vh-140px)]">
        <div className="w-full flex flex-col lg:flex-row gap-6 items-start">
          <ExploreFilterSidebar
            leftSidebarRef={leftSidebarRef}
            resetFilters={handleRequestReset}
            spotCategories={spotCategories}
            specialCategories={specialCategories}
            selectedCategory={selectedCategory}
            setSelectedCategory={handleCategoryChange}
            openNowOnly={openNowOnly}
            setOpenNowOnly={handleOpenNowChange}
            open24HoursOnly={open24HoursOnly}
            setOpen24HoursOnly={handleOpen24HoursChange}
            selectedFacilities={selectedFacilities}
            toggleFacility={toggleFacility}
            minRating={minRating}
            setMinRating={handleMinRatingChange}
            maxDistance={maxDistance}
            setMaxDistance={handleMaxDistanceChange}
          />

          <div className="flex-1 flex flex-col gap-4 w-full min-w-0">
            <ExploreViewModeToolbar
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              totalItems={totalItems}
              isLoading={isLoading}
              radiusKm={maxDistance < 25 ? maxDistance : null}
            />

            <div id="explore-results-region">
              {viewMode === 'list' ? (
                <div className="flex flex-col gap-5">
                  {isLoading ? (
                    <div className="bg-surface-card rounded-3xl p-16 text-center border border-border-hairline flex flex-col items-center justify-center min-h-[420px]">
                      <span className="material-symbols-outlined text-[38px] text-primary animate-spin mb-3">
                        progress_activity
                      </span>
                      <p className="text-sm font-bold text-on-surface">Menyaring Tempat...</p>
                      <p className="text-xs text-charcoal-subtle mt-1">
                        Memuat daftar spot nongkrong sesuai kriteria Anda
                      </p>
                    </div>
                  ) : loadError ? (
                    <div className="bg-surface-card rounded-3xl p-12 text-center border border-dashed border-error/40 flex flex-col items-center justify-center min-h-[400px]">
                      <div className="w-14 h-14 rounded-2xl bg-error/10 text-error flex items-center justify-center mb-3">
                        <span className="material-symbols-outlined text-[32px]">wifi_off</span>
                      </div>
                      <h3 className="font-bold text-base text-on-surface">Oops! Terjadi Kesalahan</h3>
                      <p className="text-xs text-charcoal-subtle mt-1.5 max-w-sm mx-auto leading-relaxed">
                        {loadError}
                      </p>
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="mt-4 px-5 py-2.5 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95 inline-flex items-center gap-1.5"
                      >
                        <span className="material-symbols-outlined text-[16px]">refresh</span>
                        <span>Coba Lagi</span>
                      </button>
                    </div>
                  ) : paginatedPlaces.length === 0 ? (
                    <div className="bg-surface-card rounded-3xl p-12 text-center border border-dashed border-border-hairline min-h-[380px] flex flex-col items-center justify-center">
                      <div className="w-14 h-14 rounded-2xl bg-surface-container flex items-center justify-center mb-3 text-charcoal-subtle">
                        <span className="material-symbols-outlined text-[32px]">search_off</span>
                      </div>
                      <h3 className="font-bold text-base text-on-surface">Tidak Ada Spot yang Sesuai</h3>
                      <p className="text-xs text-charcoal-subtle mt-1 max-w-sm mx-auto leading-relaxed">
                        Coba ubah kata kunci pencarian, kurangi pilihan fasilitas, atau perbesar radius jarak.
                      </p>
                      <button
                        type="button"
                        onClick={handleRequestReset}
                        className="mt-4 px-4 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface text-xs font-bold hover:bg-black transition-colors cursor-pointer active:scale-95 shadow-xs"
                      >
                        Reset Semua Filter
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {paginatedPlaces.map((place) => (
                        <ExplorePlaceCard
                          key={place.id}
                          place={place}
                          isFav={Array.isArray(favorites) && favorites.some((favId) => String(favId) === String(place.id))}
                          onToggleFavorite={onToggleFavorite}
                          onSelectPlaceWithState={handleSelectPlaceWithState}
                        />
                      ))}
                    </div>
                  )}

                  <ExplorePagination
                    totalItems={totalItems}
                    startIndex={startIndex}
                    endIndex={endIndex}
                    safeCurrentPage={safeCurrentPage}
                    totalPages={totalPages}
                    onPageChange={(page) => setCurrentPageNum(page)}
                  />
                </div>
              ) : (
                <div
                  className={
                    viewMode === 'split'
                      ? 'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start'
                      : 'block'
                  }
                >
                  {viewMode === 'split' && (
                    <div className="order-2 xl:order-1 xl:col-span-6 flex flex-col gap-4 min-w-0">
                      {isLoading ? (
                        <div className="bg-surface-card rounded-3xl p-16 text-center border border-border-hairline flex flex-col items-center justify-center min-h-[420px]">
                          <span className="material-symbols-outlined text-[38px] text-primary animate-spin mb-3">
                            progress_activity
                          </span>
                          <p className="text-sm font-bold text-on-surface">Menyaring Tempat...</p>
                          <p className="text-xs text-charcoal-subtle mt-1">
                            Memuat daftar spot nongkrong sesuai kriteria Anda
                          </p>
                        </div>
                      ) : loadError ? (
                        <div className="bg-surface-card rounded-3xl p-12 text-center border border-dashed border-error/40 flex flex-col items-center justify-center min-h-[400px]">
                          <div className="w-14 h-14 rounded-2xl bg-error/10 text-error flex items-center justify-center mb-3">
                            <span className="material-symbols-outlined text-[32px]">wifi_off</span>
                          </div>
                          <h3 className="font-bold text-base text-on-surface">Oops! Terjadi Kesalahan</h3>
                          <p className="text-xs text-charcoal-subtle mt-1.5 max-w-sm mx-auto leading-relaxed">
                            {loadError}
                          </p>
                          <button
                            type="button"
                            onClick={handleRetry}
                            className="mt-4 px-5 py-2.5 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95 inline-flex items-center gap-1.5"
                          >
                            <span className="material-symbols-outlined text-[16px]">refresh</span>
                            <span>Coba Lagi</span>
                          </button>
                        </div>
                      ) : paginatedPlaces.length === 0 ? (
                        <div className="bg-surface-card rounded-3xl p-12 text-center border border-dashed border-border-hairline min-h-[380px] flex flex-col items-center justify-center">
                          <div className="w-14 h-14 rounded-2xl bg-surface-container flex items-center justify-center mb-3 text-charcoal-subtle">
                            <span className="material-symbols-outlined text-[32px]">search_off</span>
                          </div>
                          <h3 className="font-bold text-base text-on-surface">Tidak Ada Spot yang Sesuai</h3>
                          <p className="text-xs text-charcoal-subtle mt-1 max-w-sm mx-auto leading-relaxed">
                            Coba ubah kata kunci pencarian, kurangi pilihan fasilitas, atau perbesar radius jarak.
                          </p>
                          <button
                            type="button"
                            onClick={handleRequestReset}
                            className="mt-4 px-4 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface text-xs font-bold hover:bg-black transition-colors cursor-pointer active:scale-95 shadow-xs"
                          >
                            Reset Semua Filter
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-4">
                          {paginatedPlaces.map((place) => (
                            <ExplorePlaceCard
                              key={place.id}
                              place={place}
                              isFav={Array.isArray(favorites) && favorites.some((favId) => String(favId) === String(place.id))}
                              onToggleFavorite={onToggleFavorite}
                              onSelectPlaceWithState={handleSelectPlaceWithState}
                              isHighlighted={String(hoveredPlaceId ?? '') === String(place.id)}
                              onHoverChange={setHoveredPlaceId}
                            />
                          ))}
                        </div>
                      )}

                      <ExplorePagination
                        totalItems={totalItems}
                        startIndex={startIndex}
                        endIndex={endIndex}
                        safeCurrentPage={safeCurrentPage}
                        totalPages={totalPages}
                        onPageChange={(page) => setCurrentPageNum(page)}
                      />
                    </div>
                  )}

                  {viewMode === 'map' && loadError ? (
                    <div className="bg-surface-card rounded-3xl p-12 text-center border border-dashed border-error/40 flex flex-col items-center justify-center min-h-[420px]">
                      <div className="w-14 h-14 rounded-2xl bg-error/10 text-error flex items-center justify-center mb-3">
                        <span className="material-symbols-outlined text-[32px]">wifi_off</span>
                      </div>
                      <h3 className="font-bold text-base text-on-surface">Oops! Terjadi Kesalahan</h3>
                      <p className="text-xs text-charcoal-subtle mt-1.5 max-w-sm mx-auto leading-relaxed">
                        {loadError}
                      </p>
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="mt-4 px-5 py-2.5 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95 inline-flex items-center gap-1.5"
                      >
                        <span className="material-symbols-outlined text-[16px]">refresh</span>
                        <span>Coba Lagi</span>
                      </button>
                    </div>
                  ) : (
                    <div
                      className={
                        viewMode === 'split'
                          ? 'order-1 xl:order-2 xl:col-span-6 w-full h-[340px] sm:h-[380px] xl:h-[calc(100dvh-11.5rem)] xl:min-h-[500px] xl:max-h-[760px] xl:sticky xl:top-[156px]'
                          : 'w-full h-[calc(100dvh-14rem)] min-h-[460px] sm:min-h-[540px] max-h-[820px]'
                      }
                    >
                      <InteractiveSpotsMap
                        places={effectiveMapPlaces}
                        activePageIds={activePageIds}
                        hoveredPlaceId={hoveredPlaceId}
                        userLocation={userLocation}
                        radiusKm={maxDistance < 25 ? maxDistance : null}
                        viewMode={viewMode}
                        isLoading={isMapLoading}
                        onSelectPlace={handleSelectPlaceWithState}
                        onResetFilters={handleRequestReset}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {isResetConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-surface-card border border-border-hairline rounded-3xl p-6 shadow-xl flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
              <span className="material-symbols-outlined text-[26px]">restart_alt</span>
            </div>
            <h3 className="font-extrabold text-base text-on-surface">Reset Semua Filter?</h3>
            <p className="text-xs text-charcoal-subtle mt-1.5 leading-relaxed">
              Tindakan ini akan mengembalikan seluruh kategori spot, pilihan fasilitas, dan setelan jarak ke kondisi awal.
            </p>
            <div className="flex items-center gap-2.5 mt-5 w-full">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-border-hairline text-xs font-bold text-on-surface hover:bg-surface transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={performReset}
                className="flex-1 py-2.5 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
              >
                Ya, Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
