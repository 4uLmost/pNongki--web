import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { api } from '../lib/api';
import { DEFAULT_USER_LOCATION } from '../lib/location';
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
import ExploreSearchModal from '../components/explore/ExploreSearchModal';
import ExploreAiModal from '../components/explore/ExploreAiModal';
import ExploreMobileMapModal from '../components/explore/ExploreMobileMapModal';
import InteractiveSpotsMap from '../components/map/InteractiveSpotsMap';

export { isPlaceNew, isPlaceTrending, isPlacePartner };

const ITEMS_PER_PAGE = 6;
const VALID_SORT_OPTIONS = ['default', 'distance', 'rating', 'newest', 'popular'];

export default function ExplorePage({
  places = [],
  loadError: propLoadError = null,
  onRetry: propOnRetry,
  favorites = [],
  onToggleFavorite,
  onSelectPlace,
  initialCategory = 'all',
  initialQuery = '',
  initialOpenMap = false,
}) {
  const { location: userLocation, setLocation } = useLocation();
  const savedState = useMemo(() => getSavedExploreState(), []);
  const hasExplicitPropFilter = Boolean(initialQuery || (initialCategory && initialCategory !== 'all'));

  const [searchQuery, setSearchQuery] = useState(() => {
    if (initialQuery) return initialQuery;
    if (hasExplicitPropFilter) return '';
    if (savedState && savedState.searchQuery !== undefined) return savedState.searchQuery;
    return '';
  });
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(() => {
    if (initialQuery) return initialQuery;
    if (hasExplicitPropFilter) return '';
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

  const [sortBy, setSortBy] = useState(() => {
    if (!hasExplicitPropFilter && savedState && VALID_SORT_OPTIONS.includes(savedState.sortBy)) {
      return savedState.sortBy;
    }
    return 'default';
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

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );
  const [isFilterOpen, setIsFilterOpen] = useState(() => {
    if (savedState && typeof savedState.isFilterOpen === 'boolean') return savedState.isFilterOpen;
    return true;
  });
  const [isMapOpen, setIsMapOpen] = useState(() => {
    if (initialOpenMap) return true;
    if (savedState && typeof savedState.isMapOpen === 'boolean') return savedState.isMapOpen;
    return typeof window !== 'undefined' ? window.innerWidth >= 1280 : true;
  });
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [mobileFilterDraft, setMobileFilterDraft] = useState(null);
  const [isMobileMapOpen, setIsMobileMapOpen] = useState(() => Boolean(initialOpenMap && !isDesktop));
  const [isSearchBarVisible, setIsSearchBarVisible] = useState(true);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [mapPlaces, setMapPlaces] = useState([]);
  const [isMapLoading, setIsMapLoading] = useState(false);
  const [hoveredPlaceId, setHoveredPlaceId] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const mobileFilterDialogRef = useRef(null);

  const aiHighlightedIds = useMemo(
    () => new Set((aiResult?.recommendations || []).map((rec) => String(rec.placeId))),
    [aiResult],
  );

  useEffect(() => {
    const dialog = mobileFilterDialogRef.current;
    if (!dialog) return;
    if (isMobileFilterOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isMobileFilterOpen]);

  const isAnyOverlayOpen = isSearchOpen || isAiOpen || isMobileFilterOpen || isMobileMapOpen;

  useEffect(() => {
    if (isAnyOverlayOpen) return undefined;
    let lastY = typeof window !== 'undefined' ? window.scrollY : 0;

    const handleScrollDirection = () => {
      const currentY = window.scrollY;
      if (currentY <= 36) {
        setIsSearchBarVisible(true);
        lastY = currentY;
        return;
      }
      const delta = currentY - lastY;
      if (Math.abs(delta) < 10) return;
      setIsSearchBarVisible(delta < 0);
      lastY = currentY;
    };

    window.addEventListener('scroll', handleScrollDirection, { passive: true });
    return () => window.removeEventListener('scroll', handleScrollDirection);
  }, [isAnyOverlayOpen]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = (event) => {
      setIsDesktop(event.matches);
      if (event.matches) {
        setIsMobileFilterOpen(false);
        setIsMobileMapOpen(false);
      } else {
        setIsMapExpanded(false);
      }
    };
    mq.addEventListener('change', handleViewportChange);
    return () => mq.removeEventListener('change', handleViewportChange);
  }, []);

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
    if (sortBy && sortBy !== 'default') {
      return sortBy;
    }
    if (selectedCategory === 'baru-ditambahkan' || selectedCategory === 'baru') {
      return 'newest';
    }
    if (selectedCategory === 'trending') {
      return 'popular';
    }
    return 'distance';
  }, [sortBy, selectedCategory]);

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

  const isMapActive = isDesktop ? isMapOpen : isMobileMapOpen;

  useEffect(() => {
    if (!isMapActive) return;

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
    isMapActive,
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
        sortBy,
        ...(isDesktop ? { isFilterOpen, isMapOpen } : {}),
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
    sortBy,
    isDesktop,
    isFilterOpen,
    isMapOpen,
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
          sortBy,
          ...(isDesktop ? { isFilterOpen, isMapOpen } : {}),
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
      maxDistance < 25 ||
      sortBy !== 'default'
    );
  }, [
    searchQuery,
    selectedCategory,
    openNowOnly,
    open24HoursOnly,
    selectedFacilities,
    minRating,
    maxDistance,
    sortBy,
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
    setSortBy('default');
    setCurrentPageNum(1);
    setAiResult(null);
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

  const openMobileFilter = () => {
    setMobileFilterDraft({
      selectedCategory,
      openNowOnly,
      open24HoursOnly,
      selectedFacilities: [...selectedFacilities],
      minRating,
      maxDistance,
      sortBy,
      location: userLocation,
    });
    setIsMobileFilterOpen(true);
  };

  const applyMobileFilterDraft = () => {
    if (mobileFilterDraft) {
      setSelectedCategory(mobileFilterDraft.selectedCategory);
      setOpenNowOnly(mobileFilterDraft.openNowOnly);
      setOpen24HoursOnly(mobileFilterDraft.open24HoursOnly);
      setSelectedFacilities(mobileFilterDraft.selectedFacilities);
      setMinRating(mobileFilterDraft.minRating);
      setMaxDistance(mobileFilterDraft.maxDistance);
      setSortBy(mobileFilterDraft.sortBy);
      if (mobileFilterDraft.location) {
        setLocation(mobileFilterDraft.location);
      }
      setCurrentPageNum(1);
    }
    setIsMobileFilterOpen(false);
  };

  const resetMobileFilterDraft = () => {
    setMobileFilterDraft({
      selectedCategory: 'all',
      openNowOnly: false,
      open24HoursOnly: false,
      selectedFacilities: [],
      minRating: 'all',
      maxDistance: 25,
      sortBy: 'default',
      location: DEFAULT_USER_LOCATION,
    });
  };

  const totalItems = catalogMeta.total;
  const totalPages = Math.max(1, catalogMeta.totalPages || 1);
  const safeCurrentPage = Math.min(Math.max(1, catalogMeta.page || currentPageNum), totalPages);
  const startIndex = totalItems === 0 ? 0 : (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = totalItems === 0 ? 0 : Math.min(startIndex + paginatedPlaces.length, totalItems);

  const activeFilterCount = useMemo(() => {
    let count = selectedFacilities.length;
    if (selectedCategory !== 'all') count += 1;
    if (openNowOnly) count += 1;
    if (open24HoursOnly) count += 1;
    if (minRating !== 'all') count += 1;
    if (maxDistance < 25) count += 1;
    if (sortBy !== 'default' && sortBy !== 'distance') count += 1;
    return count;
  }, [
    selectedFacilities.length,
    selectedCategory,
    openNowOnly,
    open24HoursOnly,
    minRating,
    maxDistance,
    sortBy,
  ]);

  const activePageIds = useMemo(() => {
    if (!isDesktop || !isMapOpen || isMapExpanded) return null;
    return new Set(paginatedPlaces.map((p) => String(p.id)));
  }, [isDesktop, isMapOpen, isMapExpanded, paginatedPlaces]);

  const effectiveMapPlaces = useMemo(() => {
    if (mapPlaces.length > 0 || isMapLoading || totalItems === 0) {
      return mapPlaces;
    }
    return paginatedPlaces;
  }, [mapPlaces, isMapLoading, totalItems, paginatedPlaces]);

  const showCenterCatalog = !(isDesktop && isMapOpen && isMapExpanded);

  return (
    <div className="w-full flex-1 flex flex-col bg-surface antialiased selection:bg-primary-container selection:text-on-primary-fixed">
      <ExploreSearchBar
        searchQuery={searchQuery}
        onClearSearch={() => handleSearchQueryChange('')}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenAi={() => setIsAiOpen(true)}
        onOpenMobileFilter={openMobileFilter}
        onOpenMobileMap={() => setIsMobileMapOpen(true)}
        activeFilterCount={activeFilterCount}
        totalItems={totalItems}
        isVisible={isSearchBarVisible}
      />

      {isDesktop && !isFilterOpen && (
        <button
          type="button"
          onClick={() => setIsFilterOpen(true)}
          aria-expanded="false"
          aria-controls="explore-filter-panel"
          aria-label="Buka panel filter"
          className="fixed left-0 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-1.5 py-3.5 px-2 rounded-r-2xl bg-inverse-surface text-inverse-on-surface border border-l-0 border-white/10 shadow-md hover:bg-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="material-symbols-outlined text-[18px] text-primary-container" aria-hidden="true">
            tune
          </span>
          <span className="text-[11px] font-extrabold leading-none">Filter</span>
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-primary-container text-on-primary-fixed text-[10px] font-extrabold leading-none">
              {activeFilterCount}
            </span>
          )}
          <span className="material-symbols-outlined text-[15px] text-inverse-on-surface/80" aria-hidden="true">
            chevron_right
          </span>
        </button>
      )}

      {isDesktop && !isMapOpen && (
        <button
          type="button"
          onClick={() => setIsMapOpen(true)}
          aria-expanded="false"
          aria-controls="explore-map-panel"
          aria-label="Buka peta interaktif"
          className="fixed right-0 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-1.5 py-3.5 px-2 rounded-l-2xl bg-inverse-surface text-inverse-on-surface border border-r-0 border-white/10 shadow-md hover:bg-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="material-symbols-outlined text-[18px] text-primary-container" aria-hidden="true">
            map
          </span>
          <span className="text-[11px] font-extrabold leading-none">Peta</span>
          <span className="px-1.5 py-0.5 rounded-full bg-primary-container text-on-primary-fixed text-[10px] font-extrabold leading-none">
            {totalItems}
          </span>
          <span className="material-symbols-outlined text-[15px] text-inverse-on-surface/80" aria-hidden="true">
            chevron_left
          </span>
        </button>
      )}

      <section className="w-full flex-1 max-w-[1600px] mx-auto px-4 md:px-8 lg:px-14 pt-4 md:pt-5 pb-8 min-h-[calc(100dvh-140px)]">
        <div className="w-full flex items-start gap-5 relative">
          {isDesktop && isFilterOpen && (
            <div
              id="explore-filter-panel"
              className={`w-72 shrink-0 sticky relative transition-[top] duration-200 ease-out motion-reduce:transition-none ${
                isSearchBarVisible ? 'top-[152px]' : 'top-[96px]'
              }`}
            >
              <div className="max-h-[calc(100dvh-10.5rem)] overflow-y-auto overscroll-contain custom-scrollbar rounded-2xl">
                <ExploreFilterSidebar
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
                  sortBy={sortMode}
                  setSortBy={(nextSort) => {
                    setSortBy(nextSort);
                    setCurrentPageNum(1);
                  }}
                  userLocation={userLocation}
                  onSelectLocation={setLocation}
                  onCollapse={() => setIsFilterOpen(false)}
                />
              </div>
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                aria-expanded="true"
                aria-controls="explore-filter-panel"
                aria-label="Sembunyikan panel filter"
                title="Sembunyikan Filter"
                className="absolute -right-4 top-1/2 -translate-y-1/2 z-20 w-7 h-16 rounded-r-xl bg-surface-card border border-l-0 border-border-hairline shadow-sm flex items-center justify-center text-charcoal-subtle hover:text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  chevron_left
                </span>
              </button>
            </div>
          )}

          {showCenterCatalog && (
            <div className="explore-catalog-container flex-1 flex flex-col gap-5 min-w-0">
              {aiResult?.recommendations?.length > 0 && (
                <div className="rounded-2xl bg-[#f4f7e4] border border-primary/25 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex items-start gap-2.5 flex-1">
                    <span
                      className="material-symbols-outlined text-[20px] text-primary-dark shrink-0 mt-0.5"
                      aria-hidden="true"
                    >
                      auto_awesome
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-primary-dark">
                        Sorotan AI ({aiResult.recommendations.length} spot direkomendasikan)
                      </p>
                      <p className="text-xs text-charcoal-subtle line-clamp-2 mt-0.5">
                        {aiResult.summary}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsAiOpen(true)}
                      className="min-h-9 px-3.5 rounded-full bg-inverse-surface text-inverse-on-surface text-xs font-bold hover:bg-black transition-colors"
                    >
                      Lihat Hasil AI
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiResult(null)}
                      className="min-h-9 px-3 rounded-full bg-surface-card border border-border-hairline text-xs font-bold text-on-surface hover:bg-surface-container transition-colors"
                    >
                      Hapus Sorotan
                    </button>
                  </div>
                </div>
              )}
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
                <div className="explore-card-grid">
                  {paginatedPlaces.map((place) => (
                    <ExplorePlaceCard
                      key={place.id}
                      place={place}
                      isFav={Array.isArray(favorites) && favorites.some((favId) => String(favId) === String(place.id))}
                      onToggleFavorite={onToggleFavorite}
                      onSelectPlaceWithState={handleSelectPlaceWithState}
                      isHighlighted={
                        (isMapActive && String(hoveredPlaceId ?? '') === String(place.id)) ||
                        aiHighlightedIds.has(String(place.id))
                      }
                      onHoverChange={isMapActive ? setHoveredPlaceId : undefined}
                    />
                  ))}
                </div>
              )}

              {!isLoading && !loadError && paginatedPlaces.length > 0 && (
                <ExplorePagination
                  totalItems={totalItems}
                  startIndex={startIndex}
                  endIndex={endIndex}
                  safeCurrentPage={safeCurrentPage}
                  totalPages={totalPages}
                  onPageChange={(page) => setCurrentPageNum(page)}
                />
              )}
            </div>
          )}

          {isDesktop && isMapOpen && (
            <div
              id="explore-map-panel"
              className={
                isMapExpanded
                  ? 'flex-1 min-w-0 h-[calc(100dvh-11.5rem)] min-h-[500px] max-h-[840px] relative flex flex-col gap-2'
                  : `w-[400px] xl:w-[460px] 2xl:w-[520px] shrink-0 sticky h-[calc(100dvh-10.5rem)] min-h-[480px] max-h-[820px] relative flex flex-col gap-2 transition-[top] duration-200 ease-out motion-reduce:transition-none ${
                      isSearchBarVisible ? 'top-[152px]' : 'top-[96px]'
                    }`
              }
            >
              <button
                type="button"
                onClick={() => {
                  setIsMapExpanded(false);
                  setIsMapOpen(false);
                }}
                aria-expanded="true"
                aria-controls="explore-map-panel"
                aria-label="Sembunyikan peta interaktif"
                title="Sembunyikan Peta"
                className="absolute -left-4 top-1/2 -translate-y-1/2 z-20 w-7 h-16 rounded-l-xl bg-surface-card border border-r-0 border-border-hairline shadow-sm flex items-center justify-center text-charcoal-subtle hover:text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  chevron_right
                </span>
              </button>

              <div className="bg-surface-card border border-border-hairline rounded-2xl px-3.5 py-2 shadow-xs flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="material-symbols-outlined text-[17px] text-primary" aria-hidden="true">
                    map
                  </span>
                  <span className="text-xs font-extrabold text-on-surface truncate">
                    Peta Interaktif
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-surface-container text-[11px] font-bold text-on-surface">
                    {totalItems}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsMapExpanded((prev) => !prev)}
                    aria-label={isMapExpanded ? 'Perkecil peta ke side panel' : 'Perbesar peta penuh'}
                    title={isMapExpanded ? 'Perkecil ke Side Panel' : 'Perbesar Peta'}
                    className="w-8 h-8 rounded-lg text-charcoal-subtle hover:text-on-surface hover:bg-surface-container flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {isMapExpanded ? 'close_fullscreen' : 'open_in_full'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMapExpanded(false);
                      setIsMapOpen(false);
                    }}
                    aria-label="Tutup peta interaktif"
                    title="Sembunyikan Peta"
                    className="w-8 h-8 rounded-lg text-charcoal-subtle hover:text-on-surface hover:bg-surface-container flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0">
                {loadError ? (
                  <div className="w-full h-full bg-surface-card border border-border-hairline rounded-b-2xl p-8 text-center flex flex-col items-center justify-center">
                    <span className="material-symbols-outlined text-[30px] text-error mb-2" aria-hidden="true">
                      wifi_off
                    </span>
                    <p className="font-bold text-sm text-on-surface">Peta tidak dapat dimuat</p>
                    <p className="text-xs text-charcoal-subtle mt-1 max-w-xs">{loadError}</p>
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="mt-3.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors"
                    >
                      Coba Lagi
                    </button>
                  </div>
                ) : (
                  <InteractiveSpotsMap
                    places={effectiveMapPlaces}
                    activePageIds={activePageIds}
                    hoveredPlaceId={hoveredPlaceId}
                    highlightedPlaceIds={aiHighlightedIds}
                    userLocation={userLocation}
                    radiusKm={maxDistance < 25 ? maxDistance : null}
                    viewMode={isMapExpanded ? 'map' : 'split'}
                    isLoading={isMapLoading}
                    onSelectPlace={handleSelectPlaceWithState}
                    onResetFilters={handleRequestReset}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <ExploreSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        initialQuery={searchQuery}
        isDesktop={isDesktop}
        userLocation={userLocation}
        suggestedPlaces={places.length > 0 ? places : paginatedPlaces}
        onSubmitQuery={(nextQuery) => {
          setSearchQuery(nextQuery);
          setDebouncedSearchQuery(nextQuery);
          setCurrentPageNum(1);
        }}
        onSelectPlace={handleSelectPlaceWithState}
      />

      <ExploreAiModal
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        isDesktop={isDesktop}
        userLocation={userLocation}
        initialResult={aiResult}
        onResultReady={setAiResult}
        onSelectPlace={handleSelectPlaceWithState}
        onShowOnMap={() => {
          if (isDesktop) {
            setIsMapOpen(true);
          } else {
            setIsMobileMapOpen(true);
          }
        }}
      />

      {!isDesktop && (
        <>
          <dialog
            ref={mobileFilterDialogRef}
            id="explore-mobile-filter-dialog"
            aria-labelledby="explore-mobile-filter-title"
            closedby="any"
            onClose={() => setIsMobileFilterOpen(false)}
            className="pnongki-fullscreen-dialog"
          >
            {isMobileFilterOpen && mobileFilterDraft && (
              <div className="w-full h-[100dvh] flex flex-col bg-surface-card text-on-surface overflow-hidden">
                <div className="px-4 py-3.5 border-b border-border-hairline flex items-center justify-between gap-3 shrink-0">
                  <h2 id="explore-mobile-filter-title" className="text-lg font-extrabold text-on-surface">
                    Filters
                  </h2>
                  <button
                    type="button"
                    onClick={() => mobileFilterDialogRef.current?.close()}
                    aria-label="Tutup filter"
                    className="min-w-11 min-h-11 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar px-4 py-2">
                  <ExploreFilterSidebar
                    embedded={true}
                    resetFilters={resetMobileFilterDraft}
                    spotCategories={spotCategories}
                    specialCategories={specialCategories}
                    selectedCategory={mobileFilterDraft.selectedCategory}
                    setSelectedCategory={(cat) =>
                      setMobileFilterDraft((prev) => ({ ...prev, selectedCategory: cat }))
                    }
                    openNowOnly={mobileFilterDraft.openNowOnly}
                    setOpenNowOnly={(val) =>
                      setMobileFilterDraft((prev) => ({ ...prev, openNowOnly: val }))
                    }
                    open24HoursOnly={mobileFilterDraft.open24HoursOnly}
                    setOpen24HoursOnly={(val) =>
                      setMobileFilterDraft((prev) => ({ ...prev, open24HoursOnly: val }))
                    }
                    selectedFacilities={mobileFilterDraft.selectedFacilities}
                    toggleFacility={(fac) =>
                      setMobileFilterDraft((prev) => ({
                        ...prev,
                        selectedFacilities: prev.selectedFacilities.includes(fac)
                          ? prev.selectedFacilities.filter((f) => f !== fac)
                          : [...prev.selectedFacilities, fac],
                      }))
                    }
                    minRating={mobileFilterDraft.minRating}
                    setMinRating={(val) =>
                      setMobileFilterDraft((prev) => ({ ...prev, minRating: val }))
                    }
                    maxDistance={mobileFilterDraft.maxDistance}
                    setMaxDistance={(val) =>
                      setMobileFilterDraft((prev) => ({ ...prev, maxDistance: val }))
                    }
                    sortBy={
                      mobileFilterDraft.sortBy === 'default' ? 'distance' : mobileFilterDraft.sortBy
                    }
                    setSortBy={(val) =>
                      setMobileFilterDraft((prev) => ({ ...prev, sortBy: val }))
                    }
                    userLocation={mobileFilterDraft.location || userLocation}
                    onSelectLocation={(nextLoc) =>
                      setMobileFilterDraft((prev) => ({ ...prev, location: nextLoc }))
                    }
                  />
                </div>

                <div className="px-4 py-3.5 border-t border-border-hairline bg-surface-card flex items-center justify-between gap-3 shrink-0 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
                  <button
                    type="button"
                    onClick={resetMobileFilterDraft}
                    className="min-h-11 px-3 rounded-xl text-sm font-bold text-on-surface underline underline-offset-4 hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={applyMobileFilterDraft}
                    className="min-h-11 px-7 rounded-full bg-inverse-surface hover:bg-black text-inverse-on-surface text-sm font-extrabold shadow-xs active:scale-98 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Terapkan
                  </button>
                </div>
              </div>
            )}
          </dialog>

          <ExploreMobileMapModal
            isOpen={isMobileMapOpen}
            onClose={() => setIsMobileMapOpen(false)}
            onOpenFilter={openMobileFilter}
            places={effectiveMapPlaces}
            totalItems={totalItems}
            favorites={favorites}
            onToggleFavorite={onToggleFavorite}
            onSelectPlace={handleSelectPlaceWithState}
            userLocation={userLocation}
            radiusKm={maxDistance < 25 ? maxDistance : null}
            activeFilterCount={activeFilterCount}
            highlightedPlaceIds={aiHighlightedIds}
            aiSummary={aiResult?.summary || ''}
            onClearAiHighlight={() => setAiResult(null)}
            isLoading={isMapLoading || isLoading}
            loadError={loadError}
            onRetry={handleRetry}
            onResetFilters={handleRequestReset}
          />
        </>
      )}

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
