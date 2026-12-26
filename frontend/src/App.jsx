import React, { Suspense, lazy, useState, useEffect, useCallback, useRef } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ConfirmLeaveDialog from './components/ConfirmLeaveDialog';
import LandingPage from './pages/LandingPage';
const FavoritesDrawer = lazy(() => import('./components/FavoritesDrawer'));
const NotificationDrawer = lazy(() => import('./components/NotificationDrawer'));
const PlaceDetailModal = lazy(() => import('./components/PlaceDetailModal'));
const InviteModal = lazy(() => import('./components/InviteModal'));
const LocationModal = lazy(() => import('./components/LocationModal'));
const AuthAlertModal = lazy(() => import('./components/AuthAlertModal'));
const PartnershipPromptModal = lazy(() => import('./components/PartnershipPromptModal'));
const ExploreSearchModal = lazy(() => import('./components/explore/ExploreSearchModal'));
const ExploreAiModal = lazy(() => import('./components/explore/ExploreAiModal'));
const ExplorePage = lazy(() => import('./pages/ExplorePage'));
const DetailPage = lazy(() => import('./pages/DetailPage'));
const WriteReviewPage = lazy(() => import('./pages/WriteReviewPage'));
const TambahTempatPage = lazy(() => import('./pages/TambahTempatPage'));
const FeedPage = lazy(() => import('./pages/FeedPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const AdminAuditPage = lazy(() => import('./pages/AdminAuditPage'));
const PartnershipPage = lazy(() => import('./pages/PartnershipPage'));
const OwnerDashboardPage = lazy(() => import('./pages/OwnerDashboardPage'));
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { LocationProvider } from './context/LocationProvider';
import { useLocation } from './context/useLocation';
import { api } from './lib/api';
import { EXPLORE_STATE_KEY, recordRecentPlace } from './components/explore/exploreData';

const VALID_PAGES = ['beranda', 'explore', 'detail', 'tulis-ulasan', 'tambah-tempat', 'edit-tempat', 'feeds', 'profile', 'admin', 'admin-audit', 'login', 'register', 'reset-password', 'partnership', 'ajukan-bisnis', 'owner-dashboard', 'owner'];

function getInitialPage() {
  try {
    const hash = window.location.hash.replace('#', '').trim();
    if (hash && VALID_PAGES.includes(hash)) {
      return hash;
    }
    const saved = localStorage.getItem('pnongki_current_page');
    if (saved && VALID_PAGES.includes(saved)) {
      return saved;
    }
  } catch {}
  return 'beranda';
}

function getInitialExploreParams() {
  try {
    localStorage.removeItem('pnongki_explore_params');
  } catch {}
  return { query: '', category: 'all' };
}

function getInitialSelectedPlace(defaultPlaces) {
  try {
    const savedId = localStorage.getItem('pnongki_selected_place_id');
    if (savedId && Array.isArray(defaultPlaces) && defaultPlaces.length > 0) {
      const found = defaultPlaces.find((p) => p && String(p.id) === String(savedId));
      if (found) return found;
    }
  } catch {}
  return defaultPlaces[0];
}

function PageSuspenseFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex-1 min-h-[60vh] w-full flex flex-col items-center justify-center gap-3 px-4 py-16 text-center"
    >
      <span
        className="material-symbols-outlined text-[32px] text-primary animate-spin motion-reduce:animate-none"
        aria-hidden="true"
      >
        progress_activity
      </span>
      <p className="text-sm font-semibold text-charcoal-subtle">
        Memuat halaman...
      </p>
    </div>
  );
}

function AppContent() {
  const { user, logout } = useAuth();
  const { location: userLocation, setLocation: setUserLocation } = useLocation();
  const currentCity = userLocation.label;
  const [currentPage, setCurrentPage] = useState(getInitialPage);
  const [previousPage, setPreviousPage] = useState('explore');
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );
  const [detailSearchOpen, setDetailSearchOpen] = useState(false);
  const [detailAiOpen, setDetailAiOpen] = useState(false);
  const [detailAiResult, setDetailAiResult] = useState(null);
  const [writeReviewContext, setWriteReviewContext] = useState({ place: null, existingReview: null });
  const [detailReturnState, setDetailReturnState] = useState({ tab: 'fasilitas', toast: '' });
  const [places, setPlaces] = useState([]);
  const [isPlacesLoading, setIsPlacesLoading] = useState(true);
  const [placesError, setPlacesError] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [favoritesDrawerOpen, setFavoritesDrawerOpen] = useState(false);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [selectedPlaceForModal, setSelectedPlaceForModal] = useState(null);
  const [inviteModalPlace, setInviteModalPlace] = useState(null);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [authAlertOpen, setAuthAlertOpen] = useState(false);
  const [partnershipModalOpen, setPartnershipModalOpen] = useState(false);
  const [tambahTempatMode, setTambahTempatMode] = useState('normal');
  const [editPlaceContext, setEditPlaceContext] = useState(() => {
    try {
      const saved = sessionStorage.getItem('pnongki_edit_place_context');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const [profileReturnToast, setProfileReturnToast] = useState('');
  const [ownerReturnState, setOwnerReturnState] = useState({ tab: null, toast: '' });
  const [exploreParams, setExploreParams] = useState(getInitialExploreParams);
  const [openExploreMap, setOpenExploreMap] = useState(false);
  const [profileParams, setProfileParams] = useState({ tab: null, modal: null });
  const [profileSubHeader, setProfileSubHeader] = useState(null);
  const [ownerDesktopSidebarOpen, setOwnerDesktopSidebarOpen] = useState(true);
  const [ownerMobileDrawerOpen, setOwnerMobileDrawerOpen] = useState(false);
  const [adminDesktopSidebarOpen, setAdminDesktopSidebarOpen] = useState(true);
  const [adminMobileDrawerOpen, setAdminMobileDrawerOpen] = useState(false);
  const [adminAuditContext, setAdminAuditContext] = useState(() => {
    try {
      const saved = sessionStorage.getItem('pnongki_admin_audit_context');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const [adminReturnState, setAdminReturnState] = useState({ tab: null, toast: '' });
  const [authNotice, setAuthNotice] = useState('');
  const [authSuccessNotice, setAuthSuccessNotice] = useState('');
  const [resetPasswordContext, setResetPasswordContext] = useState({ email: '', returnTo: 'login' });
  const [leaveDialogState, setLeaveDialogState] = useState(null);
  const currentPageRef = useRef(currentPage);
  const isPlaceFormDirtyRef = useRef(false);
  const pendingLeaveActionRef = useRef(null);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  const handlePlaceFormDirtyChange = useCallback((dirty) => {
    isPlaceFormDirtyRef.current = Boolean(dirty);
  }, []);

  const requestLeavePlaceForm = useCallback((action) => {
    const activePage = currentPageRef.current;
    const isPlaceFormPage =
      activePage === 'tambah-tempat' || activePage === 'edit-tempat';

    if (isPlaceFormPage && isPlaceFormDirtyRef.current) {
      pendingLeaveActionRef.current = action;
      setLeaveDialogState({
        mode: activePage === 'edit-tempat' ? 'edit' : 'add',
      });
      return false;
    }

    action();
    return true;
  }, []);

  const handleStayOnPlaceForm = useCallback(() => {
    pendingLeaveActionRef.current = null;
    setLeaveDialogState(null);
  }, []);

  const handleConfirmLeavePlaceForm = useCallback(() => {
    const action = pendingLeaveActionRef.current;
    pendingLeaveActionRef.current = null;
    isPlaceFormDirtyRef.current = false;
    setLeaveDialogState(null);
    if (typeof action === 'function') {
      action();
    }
  }, []);
  const [backendStatus, setBackendStatus] = useState({
    connected: false,
    message: 'Memeriksa koneksi...',
  });

  // Fungsi pengambil data tempat dari Database / API (mendukung Retry / Coba Lagi)
  const loadPlaces = useCallback(async () => {
    setIsPlacesLoading(true);
    setPlacesError(null);
    try {
      const remotePlaces = await api.getPlaces({
        limit: 50,
        lat: userLocation.latitude,
        lng: userLocation.longitude,
      });
      if (Array.isArray(remotePlaces) && remotePlaces.length > 0) {
        setPlaces(remotePlaces);
        setSelectedPlace((prev) => {
          const savedId = localStorage.getItem('pnongki_selected_place_id');
          const targetId = savedId || prev?.id;
          if (targetId) {
            const found = remotePlaces.find((p) => p && String(p.id) === String(targetId));
            if (found) return found;
          }
          return remotePlaces[0];
        });
      } else {
        setPlaces([]);
      }
    } catch (err) {
      console.warn('Gagal memuat tempat:', err);
      setPlaces([]);
      setPlacesError(
        err.message || 'Gagal memuat daftar tempat. Periksa koneksi internet Anda lalu coba lagi.'
      );
    } finally {
      setIsPlacesLoading(false);
    }
  }, [userLocation.latitude, userLocation.longitude]);

  // Check Backend NestJS API integration & load initial data
  useEffect(() => {
    let isMounted = true;
    api
      .checkHealth()
      .then((data) => {
        if (!isMounted) return;
        if (data.status === 'ok') {
          setBackendStatus({ connected: true, message: 'Layanan aktif' });
        } else {
          setBackendStatus({ connected: false, message: 'Layanan sedang tidak tersedia' });
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setBackendStatus({ connected: false, message: 'Layanan sedang tidak tersedia' });
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    loadPlaces();
  }, [loadPlaces]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Sinkronkan halaman aktif ke localStorage dan URL hash agar saat refresh tetap di halaman terakhir
  useEffect(() => {
    try {
      localStorage.setItem('pnongki_current_page', currentPage);
      if (currentPage === 'beranda') {
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else {
        if (window.location.hash !== `#${currentPage}`) {
          window.location.hash = currentPage;
        }
      }
    } catch {}
  }, [currentPage]);

  const getActiveAuthUser = useCallback(
    (overrideUser) => {
      if (overrideUser) return overrideUser;
      if (user) return user;
      try {
        const saved = localStorage.getItem('pnongki_auth_user');
        if (saved) return JSON.parse(saved);
      } catch {}
      return null;
    },
    [user],
  );

  const applyHashNavigation = useCallback(
    (rawHash) => {
      if (rawHash && VALID_PAGES.includes(rawHash)) {
        const activeUser = getActiveAuthUser();
        if ((rawHash === 'tambah-tempat' || rawHash === 'edit-tempat' || rawHash === 'feeds' || rawHash === 'partnership' || rawHash === 'ajukan-bisnis') && !activeUser) {
          setAuthAlertOpen(true);
          return;
        }
        if (rawHash === 'tulis-ulasan' && !activeUser) {
          setAuthNotice('Silakan masuk terlebih dahulu untuk menulis ulasan.');
          setCurrentPage('login');
          return;
        }
        if (rawHash === 'admin' || rawHash === 'admin-audit') {
          const cleanEmail = (activeUser?.email || '').toLowerCase().trim();
          const isSuperAdmin = activeUser?.role === 'super_admin' || cleanEmail === 'superadmin@admin.pnongki';
          const isAdmin = isSuperAdmin || activeUser?.role === 'admin' || cleanEmail.includes('@admin.pnongki');
          if (!activeUser || !isAdmin) {
            setAuthNotice('Silakan masuk dengan akun admin (@admin.pnongki) untuk mengakses Dashboard Admin.');
            setCurrentPage('login');
            return;
          }
          setAuthNotice('');
        }
        setCurrentPage(rawHash);
      } else if (!rawHash) {
        setCurrentPage('beranda');
      }
    },
    [getActiveAuthUser],
  );

  // Dukung tombol Back / Forward browser via hash navigation
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '').trim();
      const activePage = currentPageRef.current;
      const targetPage = hash || 'beranda';
      const isLeavingPlaceForm =
        (activePage === 'tambah-tempat' || activePage === 'edit-tempat') &&
        isPlaceFormDirtyRef.current &&
        targetPage !== activePage;

      if (isLeavingPlaceForm) {
        // Kembalikan URL hash sementara hingga pengguna mengonfirmasi keluar
        window.history.pushState(null, '', `#${activePage}`);
        pendingLeaveActionRef.current = () => applyHashNavigation(hash);
        setLeaveDialogState({
          mode: activePage === 'edit-tempat' ? 'edit' : 'add',
        });
        return;
      }

      applyHashNavigation(hash);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [applyHashNavigation]);

  // Auth guard jika user refresh langsung di rute terproteksi tanpa login
  useEffect(() => {
    const activeUser = getActiveAuthUser();
    if ((currentPage === 'tambah-tempat' || currentPage === 'edit-tempat' || currentPage === 'feeds' || currentPage === 'partnership' || currentPage === 'ajukan-bisnis') && !activeUser) {
      setAuthAlertOpen(true);
    }
    if (currentPage === 'tulis-ulasan' && !activeUser) {
      setAuthNotice('Silakan masuk terlebih dahulu untuk menulis ulasan.');
      setCurrentPage('login');
    }
    if (currentPage !== 'profile' && currentPage !== 'profil') {
      setProfileSubHeader(null);
    }
    if (currentPage !== 'owner-dashboard' && currentPage !== 'owner') {
      setOwnerMobileDrawerOpen(false);
    }
  }, [currentPage, getActiveAuthUser]);

  const fetchUserNotifications = useCallback(() => {
    if (!user?.id) return;
    api.getNotifications().then((notifs) => {
      setNotifications(Array.isArray(notifs) ? notifs : []);
    }).catch((err) => {
      console.warn('Gagal memuat notifikasi:', err);
    });
  }, [user?.id]);

  // Fetch user-specific favorites & notifications on login/logout
  useEffect(() => {
    let isMounted = true;
    if (!user?.id) {
      setFavorites([]);
      setNotifications([]);
      return;
    }

    api.getFavorites().then((favs) => {
      if (isMounted) {
        setFavorites(Array.isArray(favs) ? favs : []);
      }
    }).catch(() => {});

    fetchUserNotifications();

    const interval = setInterval(() => {
      fetchUserNotifications();
    }, 15000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [user?.id, fetchUserNotifications]);

  useEffect(() => {
    if (notificationDrawerOpen) {
      fetchUserNotifications();
    }
  }, [notificationDrawerOpen, fetchUserNotifications]);

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isUnread: false, isRead: true })));
    if (user?.id) {
      api.markNotificationsRead({ markAll: true }).catch(() => {});
    }
  };

  const handleMarkNotificationAsRead = (notifId) => {
    if (!notifId) return;
    setNotifications((prev) =>
      prev.map((n) =>
        String(n.id) === String(notifId) ? { ...n, isUnread: false, isRead: true } : n
      )
    );
    if (user?.id) {
      api.markNotificationsRead({ notifId: String(notifId) }).catch(() => {});
    }
  };

  const handleDeleteNotification = (notifId) => {
    if (!notifId) return;
    setNotifications((prev) => prev.filter((n) => String(n.id) !== String(notifId)));
    if (user?.id) {
      api.deleteNotifications({ notifId: String(notifId) }).catch(() => {});
    }
  };

  const handleClearAllNotifications = () => {
    setNotifications([]);
    if (user?.id) {
      api.deleteNotifications({ deleteAll: true }).catch(() => {});
    }
  };

  // Handle navigation with authentication guards
  const performNavigate = (page, params = {}) => {
    if (page === 'partnership-modal') {
      setPartnershipModalOpen(true);
      return;
    }

    if (params.notice) {
      setAuthNotice(params.notice);
    } else if (page !== 'login' && page !== 'register') {
      setAuthNotice('');
    }

    if (params.successNotice) {
      setAuthSuccessNotice(params.successNotice);
    } else if (page !== 'login') {
      setAuthSuccessNotice('');
    }

    if (page === 'reset-password') {
      setResetPasswordContext({
        email: params.email || '',
        returnTo: params.returnTo || 'login',
      });
    }

    const activeUser = getActiveAuthUser(params.user);

    // PROTECTED ROUTES: Tambah Tempat, Edit Tempat, Feeds, dan Partnership WAJIB LOGIN
    if ((page === 'tambah-tempat' || page === 'edit-tempat' || page === 'feeds' || page === 'feed' || page === 'partnership' || page === 'ajukan-bisnis') && !activeUser) {
      setAuthAlertOpen(true);
      return;
    }

    if (page === 'tulis-ulasan' && !activeUser) {
      setAuthNotice('Silakan masuk terlebih dahulu untuk menulis ulasan.');
      setCurrentPage('login');
      return;
    }

    if (page === 'tambah-tempat') {
      setTambahTempatMode(params.mode || 'normal');
    }

    if (page === 'edit-tempat') {
      const nextEditContext = {
        place: params.place || null,
        returnPage: params.returnPage || 'profile',
        returnTab:
          params.returnTab ||
          (params.returnPage === 'owner-dashboard' ? 'profil' : 'tempat-saya'),
      };
      setEditPlaceContext(nextEditContext);
      try {
        sessionStorage.setItem('pnongki_edit_place_context', JSON.stringify(nextEditContext));
      } catch {}
    }

    if (page === 'owner-dashboard' || page === 'owner') {
      if (params.tab || params.toast) {
        setOwnerReturnState({
          tab: params.tab || null,
          toast: params.toast || '',
        });
      }
    }

    if (page === 'admin' || page === 'admin-audit') {
      const cleanEmail = (activeUser?.email || '').toLowerCase().trim();
      const isSuperAdmin = activeUser?.role === 'super_admin' || cleanEmail === 'superadmin@admin.pnongki';
      const isAdmin = isSuperAdmin || activeUser?.role === 'admin' || cleanEmail.includes('@admin.pnongki');

      if (!activeUser || !isAdmin) {
        setAuthNotice('Silakan masuk dengan akun admin (@admin.pnongki) untuk mengakses Dashboard Admin.');
        setCurrentPage('login');
        return;
      }
      setAuthNotice('');
    }

    if (page === 'admin-audit') {
      const nextContext = {
        place: params.place || null,
        mode: params.mode === 'partnership' ? 'partnership' : 'place',
        returnTab:
          params.returnTab ||
          (params.mode === 'partnership' ? 'approval-partner' : 'approval-tempat'),
      };
      setAdminAuditContext(nextContext);
      try {
        sessionStorage.setItem('pnongki_admin_audit_context', JSON.stringify(nextContext));
      } catch {}
    }

    if (page === 'admin' && (params.tab || params.toast)) {
      setAdminReturnState({
        tab: params.tab || null,
        toast: params.toast || '',
      });
    }

    if (page === 'owner-dashboard' || page === 'owner') {
      if (!activeUser) {
        setAuthNotice('Silakan masuk terlebih dahulu untuk mengakses Dashboard Owner.');
        setCurrentPage('login');
        return;
      }
      setAuthNotice('');
    }

    if (page === 'explore') {
      const nextParams = {
        category: params.category || 'all',
        query: params.query || '',
      };
      setExploreParams(nextParams);
      if (params.query === undefined) {
        try {
          const saved = sessionStorage.getItem(EXPLORE_STATE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed && parsed.searchQuery) {
              parsed.searchQuery = '';
              sessionStorage.setItem(EXPLORE_STATE_KEY, JSON.stringify(parsed));
            }
          }
        } catch {}
      }
      setOpenExploreMap(Boolean(params.openMap));
    } else {
      setExploreParams({ category: 'all', query: '' });
      setOpenExploreMap(false);
    }
    if (params.place) {
      setSelectedPlace(params.place);
      if (params.place.id) {
        try {
          localStorage.setItem('pnongki_selected_place_id', String(params.place.id));
        } catch {}
      }
    }
    if (page === 'profile' || page === 'profil') {
      setProfileParams({
        tab: params.tab || 'tempat-saya',
        modal: params.modal || null,
        scrollToRewards: Boolean(params.scrollToRewards),
      });
      if (params.toast) {
        setProfileReturnToast(params.toast);
      }
    } else {
      setProfileParams({ tab: null, modal: null, scrollToRewards: false });
    }
    setOwnerMobileDrawerOpen(false);
    setAdminMobileDrawerOpen(false);
    setCurrentPage((prev) => {
      if (page === 'detail' && prev !== 'detail') {
        setPreviousPage(prev);
      }
      return page;
    });
    const isReturningToExplore =
      page === 'explore' &&
      params.category === undefined &&
      params.query === undefined &&
      !params.openMap;
    if (!params.scrollToRewards && !isReturningToExplore) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavigate = (page, params = {}) => {
    if (page === 'partnership-modal') {
      setPartnershipModalOpen(true);
      return;
    }

    const activePage = currentPageRef.current;
    const isReplacingTambahMode =
      activePage === 'tambah-tempat' &&
      page === 'tambah-tempat' &&
      (params.mode || 'normal') !== tambahTempatMode;
    const isReplacingEditTarget =
      activePage === 'edit-tempat' &&
      page === 'edit-tempat' &&
      String(params.place?.id || '') !== String(editPlaceContext?.place?.id || '');
    const isLeavingCurrentForm =
      page !== activePage || isReplacingTambahMode || isReplacingEditTarget;

    if (isLeavingCurrentForm) {
      requestLeavePlaceForm(() => performNavigate(page, params));
      return;
    }

    performNavigate(page, params);
  };

  const handleDetailBack = useCallback(() => {
    const fallbackTarget = previousPage && previousPage !== 'detail' ? previousPage : 'explore';
    setCurrentPage(fallbackTarget);
  }, [previousPage]);

  const handleOpenWriteReview = useCallback(
    (placeArg = null, existingReviewArg = null) => {
      const activeUser = user || (() => {
        try {
          const saved = localStorage.getItem('pnongki_auth_user');
          return saved ? JSON.parse(saved) : null;
        } catch {
          return null;
        }
      })();
      if (!activeUser) {
        setAuthNotice('Silakan masuk terlebih dahulu untuk menulis ulasan.');
        setCurrentPage('login');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const target = placeArg || selectedPlace || places[0] || null;
      setWriteReviewContext({
        place: target,
        existingReview: existingReviewArg || null,
      });
      if (target?.id) {
        setSelectedPlace(target);
        try {
          localStorage.setItem('pnongki_selected_place_id', String(target.id));
        } catch {}
      }
      setCurrentPage('tulis-ulasan');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user, selectedPlace, places],
  );

  const handleWriteReviewCancel = useCallback(() => {
    setWriteReviewContext({ place: null, existingReview: null });
    setCurrentPage('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleConsumeDetailToast = useCallback(() => {
    setDetailReturnState((prev) => (prev.toast ? { ...prev, toast: '' } : prev));
  }, []);

  // Handle adding new place to backend & local state
  const handleAddPlace = async (newPlace) => {
    try {
      if (newPlace?.status && newPlace.status !== 'approved') {
        return;
      }
      if (newPlace?.id) {
        setPlaces((prev) => {
          const exists = prev.some((p) => p && String(p.id) === String(newPlace.id));
          return exists ? prev : [newPlace, ...prev];
        });
        return;
      }
      const saved = await api.createPlace(newPlace);
      if (saved?.status === 'approved') {
        setPlaces((prev) => [saved, ...prev]);
      }
    } catch (err) {
      console.error('Gagal menambahkan tempat:', err);
      alert('Gagal menyimpan tempat. Periksa koneksi internet Anda lalu coba lagi.');
    }
  };

  // Handle direct place update sync from detail/reviews
  const handlePlaceUpdated = useCallback((updatedPlace) => {
    if (!updatedPlace?.id) return;
    setSelectedPlace((prev) =>
      prev && String(prev.id) === String(updatedPlace.id)
        ? { ...prev, ...updatedPlace }
        : prev,
    );
    setPlaces((prev) =>
      prev.map((item) =>
        item && String(item.id) === String(updatedPlace.id)
          ? { ...item, ...updatedPlace }
          : item,
      ),
    );
  }, []);

  const handleWriteReviewSuccess = useCallback(
    ({ placeId, result, toast }) => {
      if (result?.placeRating && placeId) {
        handlePlaceUpdated({
          id: placeId,
          rating: result.placeRating.rating,
          reviewCount: result.placeRating.reviewCount,
          reviewsCount: result.placeRating.reviewCount,
          review_count: result.placeRating.reviewCount,
        });
      }
      setWriteReviewContext({ place: null, existingReview: null });
      setDetailReturnState({
        tab: 'ulasan',
        toast: toast || 'Ulasan kamu tersimpan.',
      });
      setCurrentPage('detail');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handlePlaceUpdated],
  );

  // Handle direct place selection to open DetailPage
  const handleSelectPlace = (place) => {
    requestLeavePlaceForm(() => {
      recordRecentPlace(place);
      setSelectedPlace(place);
      setExploreParams({ category: 'all', query: '' });
      setDetailReturnState({ tab: 'fasilitas', toast: '' });
      if (place?.id) {
        try {
          localStorage.setItem('pnongki_selected_place_id', String(place.id));
        } catch {}
      }
      setCurrentPage((prev) => {
        if (prev !== 'detail') {
          setPreviousPage(prev);
        }
        return 'detail';
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  // Toggle favorite connected to backend & database
  const handleToggleFavorite = (id, e) => {
    if (e) e.stopPropagation();
    if (!user?.id) {
      setAuthAlertOpen(true);
      return;
    }
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    api.toggleFavorite(id).then((res) => {
      if (Array.isArray(res?.favorites)) {
        setFavorites(res.favorites);
      }
    }).catch(() => {});
  };

  const handleRemoveFavorite = (id) => {
    if (!user?.id) {
      setAuthAlertOpen(true);
      return;
    }
    setFavorites((prev) => prev.filter((item) => item !== id));
    api.toggleFavorite(id).then((res) => {
      if (Array.isArray(res?.favorites)) {
        setFavorites(res.favorites);
      }
    }).catch(() => {});
  };

  const handleClearFavorites = () => {
    if (!user?.id) return;
    setFavorites([]);
    api.clearFavorites().catch(() => {});
  };

  const handleLogout = () => {
    requestLeavePlaceForm(async () => {
      await logout();
      setFavorites([]);
      setNotifications([]);
      performNavigate('login');
    });
  };

  const handlePartnershipModalChoice = (choice) => {
    setPartnershipModalOpen(false);
    if (choice === 'already_registered') {
      handleNavigate('partnership');
    } else if (choice === 'new_place') {
      handleNavigate('tambah-tempat', { mode: 'partnership' });
    }
  };

  const handleConsumeAdminReturnState = useCallback(() => {
    setAdminReturnState({ tab: null, toast: '' });
  }, []);

  const handleConsumeProfileReturnToast = useCallback(() => {
    setProfileReturnToast('');
  }, []);

  const handleConsumeOwnerReturnState = useCallback(() => {
    setOwnerReturnState({ tab: null, toast: '' });
  }, []);

  const clearEditPlaceContext = useCallback(() => {
    setEditPlaceContext(null);
    try {
      sessionStorage.removeItem('pnongki_edit_place_context');
    } catch {}
  }, []);

  const isAuthPage =
    currentPage === 'login' ||
    currentPage === 'register' ||
    currentPage === 'reset-password';
  const isOwnerDashboardPage = currentPage === 'owner-dashboard' || currentPage === 'owner';
  const isAdminDashboardPage = currentPage === 'admin';
  const isAdminAuditPage = currentPage === 'admin-audit';
  const isEditPlacePage = currentPage === 'edit-tempat';

  const handleReturnFromEditPlace = (returnCtx = editPlaceContext) => {
    requestLeavePlaceForm(() => {
      clearEditPlaceContext();
      performNavigate(returnCtx?.returnPage || 'profile', {
        tab:
          returnCtx?.returnTab ||
          (returnCtx?.returnPage === 'owner-dashboard' ? 'profil' : 'tempat-saya'),
      });
    });
  };

  const cleanUserEmail = (user?.email || '').toLowerCase().trim();
  const isSuperAdminUser = user?.role === 'super_admin' || cleanUserEmail === 'superadmin@admin.pnongki';

  const activeProfileSubHeader =
    currentPage === 'profile' || currentPage === 'profil' ? profileSubHeader : null;

  const isOwnerSidebarOpen = isDesktop ? ownerDesktopSidebarOpen : ownerMobileDrawerOpen;
  const isAdminSidebarOpen = isDesktop ? adminDesktopSidebarOpen : adminMobileDrawerOpen;

  const activeSubPageHeader =
    activeProfileSubHeader ||
    (isOwnerDashboardPage
      ? {
          title: 'Portal Owner',
          onBack: () => handleNavigate('profile', { tab: 'kemitraan' }),
          onToggleSidebar: () => {
            if (isDesktop) {
              setOwnerDesktopSidebarOpen((prev) => !prev);
            } else {
              setOwnerMobileDrawerOpen((prev) => !prev);
            }
          },
          isSidebarOpen: isOwnerSidebarOpen,
          sidebarToggleLabel: isOwnerSidebarOpen
            ? 'Tutup sidebar Portal Owner'
            : 'Buka sidebar Portal Owner',
        }
      : isAdminDashboardPage
      ? {
          title: isSuperAdminUser ? 'Panel Super Admin' : 'Panel Admin',
          onBack: () => handleNavigate('beranda'),
          onToggleSidebar: () => {
            if (isDesktop) {
              setAdminDesktopSidebarOpen((prev) => !prev);
            } else {
              setAdminMobileDrawerOpen((prev) => !prev);
            }
          },
          isSidebarOpen: isAdminSidebarOpen,
          sidebarToggleLabel: isAdminSidebarOpen
            ? 'Tutup sidebar Dashboard Admin'
            : 'Buka sidebar Dashboard Admin',
        }
      : isAdminAuditPage
      ? {
          title:
            adminAuditContext?.mode === 'partnership'
              ? 'Audit Kemitraan Bisnis'
              : 'Audit Pengajuan Tempat',
          onBack: () =>
            handleNavigate('admin', {
              tab: adminAuditContext?.returnTab || 'approval-tempat',
            }),
        }
      : isEditPlacePage
      ? {
          title: 'Edit Tempat',
          onBack: () => handleReturnFromEditPlace(editPlaceContext),
        }
      : null);

  return (
    <div
      className={`bg-surface font-sans text-on-surface antialiased flex flex-col min-h-screen selection:bg-primary-container selection:text-on-primary-fixed ${
        isAuthPage || currentPage === 'detail' || currentPage === 'tulis-ulasan' || activeSubPageHeader
          ? ''
          : 'pb-16 lg:pb-0'
      }`}
    >
      {/* 1. REUSABLE NAVBAR (Disembunyikan pada Halaman Login & Register) */}
      {!isAuthPage && (
        <Navbar
          currentPage={currentPage}
          onNavigate={handleNavigate}
          onBack={currentPage === 'tulis-ulasan' ? handleWriteReviewCancel : handleDetailBack}
          subPageHeader={activeSubPageHeader}
          onOpenDetailSearch={() => setDetailSearchOpen(true)}
          onOpenDetailAi={() => setDetailAiOpen(true)}
          favoritesCount={favorites.length}
          notificationsCount={notifications.filter((n) => n.isUnread).length}
          onOpenFavorites={() => setFavoritesDrawerOpen(true)}
          onOpenNotifications={() => setNotificationDrawerOpen(true)}
          currentUser={user}
          onLogout={handleLogout}
          onOpenPartnershipModal={() => setPartnershipModalOpen(true)}
        />
      )}

      {/* 2. PAGE CONTENT ROUTER */}
      <main className={`w-full flex-1 flex flex-col ${isAuthPage ? '' : 'pt-16 lg:pt-20'}`}>
        <Suspense fallback={<PageSuspenseFallback />}>
        {currentPage === 'beranda' ? (
          <LandingPage
            places={places}
            isLoading={isPlacesLoading}
            loadError={placesError}
            onRetry={loadPlaces}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onSelectPlace={handleSelectPlace}
            onNavigate={handleNavigate}
            currentCity={currentCity}
            onOpenLocationModal={() => setLocationModalOpen(true)}
            backendStatus={backendStatus}
          />
        ) : currentPage === 'explore' ? (
          <ExplorePage
            places={places}
            isLoading={isPlacesLoading}
            loadError={placesError}
            onRetry={loadPlaces}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onSelectPlace={handleSelectPlace}
            currentCity={currentCity}
            onOpenLocationModal={() => setLocationModalOpen(true)}
            initialCategory={exploreParams.category}
            initialQuery={exploreParams.query}
            initialOpenMap={openExploreMap}
          />
        ) : currentPage === 'detail' ? (
          <DetailPage
            place={selectedPlace || places[0]}
            selectedPlaceId={
              selectedPlace?.id ||
              (() => {
                try {
                  return localStorage.getItem('pnongki_selected_place_id');
                } catch {
                  return null;
                }
              })() ||
              places[0]?.id ||
              null
            }
            isLoading={isPlacesLoading}
            loadError={placesError}
            onRetry={loadPlaces}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onPlaceUpdated={handlePlaceUpdated}
            onNavigate={handleNavigate}
            onBack={handleDetailBack}
            onOpenWriteReview={handleOpenWriteReview}
            initialTab={detailReturnState.tab}
            initialToast={detailReturnState.toast}
            onConsumeInitialToast={handleConsumeDetailToast}
            onInviteClick={(place) => setInviteModalPlace(place)}
            currentCity={currentCity}
          />
        ) : currentPage === 'tulis-ulasan' ? (
          <WriteReviewPage
            place={writeReviewContext.place || selectedPlace || places[0]}
            selectedPlaceId={
              writeReviewContext.place?.id ||
              selectedPlace?.id ||
              (() => {
                try {
                  return localStorage.getItem('pnongki_selected_place_id');
                } catch {
                  return null;
                }
              })() ||
              places[0]?.id ||
              null
            }
            existingReview={writeReviewContext.existingReview}
            isPlacesLoading={isPlacesLoading}
            onCancel={handleWriteReviewCancel}
            onSuccess={handleWriteReviewSuccess}
            onNavigate={handleNavigate}
          />
        ) : currentPage === 'tambah-tempat' ? (
          user ? (
            <TambahTempatPage
              key={`create-${tambahTempatMode}`}
              onNavigate={handleNavigate}
              onAddPlace={handleAddPlace}
              onDirtyChange={handlePlaceFormDirtyChange}
              mode={tambahTempatMode}
            />
          ) : (
            <div className="flex-1 max-w-[1280px] mx-auto px-4 py-20 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary-container/40 text-on-primary-container flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-[32px]">lock</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-on-surface mb-2">
                Akses Terbatas
              </h2>
              <p className="text-sm text-charcoal-subtle max-w-md mb-6 font-medium">
                Untuk menggunakan fitur ini anda harus login
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleNavigate('login')}
                  className="py-2.5 px-6 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-sm font-bold shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">login</span>
                  <span>Masuk</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('register')}
                  className="py-2.5 px-6 rounded-xl bg-primary-container hover:bg-accent-hover text-on-surface text-sm font-bold shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                  <span>Daftar</span>
                </button>
              </div>
            </div>
          )
        ) : currentPage === 'edit-tempat' ? (
          user ? (
            <TambahTempatPage
              key={
                editPlaceContext?.place?.id
                  ? `edit-${editPlaceContext.place.id}`
                  : 'edit-empty'
              }
              mode="edit"
              editingPlace={editPlaceContext?.place || null}
              editReturnContext={editPlaceContext}
              onNavigate={handleNavigate}
              onDirtyChange={handlePlaceFormDirtyChange}
              onCancelEdit={(returnCtx) => handleReturnFromEditPlace(returnCtx)}
              onEditSuccess={({ updatedPlace, returnContext, toastMessage }) => {
                isPlaceFormDirtyRef.current = false;
                if (updatedPlace?.id) {
                  if (String(updatedPlace.status || '').toLowerCase() === 'approved') {
                    handlePlaceUpdated(updatedPlace);
                  } else {
                    setPlaces((prev) =>
                      prev.filter((p) => String(p?.id) !== String(updatedPlace.id)),
                    );
                  }
                  loadPlaces();
                }
                clearEditPlaceContext();
                performNavigate(returnContext?.returnPage || 'profile', {
                  tab:
                    returnContext?.returnTab ||
                    (returnContext?.returnPage === 'owner-dashboard'
                      ? 'profil'
                      : 'tempat-saya'),
                  toast: toastMessage || 'Perubahan data tempat berhasil disimpan.',
                });
              }}
            />
          ) : (
            <div className="flex-1 max-w-[1280px] mx-auto px-4 py-20 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary-container/40 text-on-primary-container flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-[32px]">lock</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-on-surface mb-2">
                Akses Terbatas
              </h2>
              <p className="text-sm text-charcoal-subtle max-w-md mb-6 font-medium">
                Untuk mengubah data tempat Anda harus login terlebih dahulu
              </p>
              <button
                type="button"
                onClick={() => handleNavigate('login')}
                className="py-2.5 px-6 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-sm font-bold shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">login</span>
                <span>Masuk</span>
              </button>
            </div>
          )
        ) : currentPage === 'feeds' || currentPage === 'feed' ? (
          user ? (
            <FeedPage
              places={places}
              onNavigate={handleNavigate}
              onSelectPlace={handleSelectPlace}
              currentUser={user}
            />
          ) : (
            <div className="flex-1 max-w-[1280px] mx-auto px-4 py-20 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary-container/40 text-on-primary-container flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-[32px]">lock</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-on-surface mb-2">
                Akses Terbatas
              </h2>
              <p className="text-sm text-charcoal-subtle max-w-md mb-6 font-medium">
                Untuk menggunakan fitur ini anda harus login
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleNavigate('login')}
                  className="py-2.5 px-6 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-sm font-bold shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">login</span>
                  <span>Masuk</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('register')}
                  className="py-2.5 px-6 rounded-xl bg-primary-container hover:bg-accent-hover text-on-surface text-sm font-bold shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">person_add</span>
                  <span>Daftar</span>
                </button>
              </div>
            </div>
          )
        ) : currentPage === 'profile' || currentPage === 'profil' ? (
          <ProfilePage
            key={`profile-${user?.id || 'guest'}-${profileParams.tab || 'default'}-${profileParams.modal || 'none'}-${
              profileParams.scrollToRewards ? 'scroll' : 'noscroll'
            }`}
            onNavigate={handleNavigate}
            onSelectPlace={handleSelectPlace}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            places={places}
            initialTab={profileParams.tab}
            initialModal={profileParams.modal}
            returnToast={profileReturnToast}
            onConsumeReturnToast={handleConsumeProfileReturnToast}
            scrollToRewards={profileParams.scrollToRewards}
            currentUser={user}
            isDesktop={isDesktop}
            onSubHeaderChange={setProfileSubHeader}
            onOpenPartnershipModal={() => setPartnershipModalOpen(true)}
            onRefreshNotifications={fetchUserNotifications}
            isLoadingPlaces={isPlacesLoading}
            loadPlacesError={placesError}
            onRetryPlaces={loadPlaces}
          />
        ) : currentPage === 'owner-dashboard' || currentPage === 'owner' ? (
          <OwnerDashboardPage
            places={places}
            onNavigate={handleNavigate}
            onSelectPlace={handleSelectPlace}
            onPlaceUpdated={handlePlaceUpdated}
            currentUser={user}
            selectedPlace={selectedPlace}
            initialTab={ownerReturnState.tab}
            returnToast={ownerReturnState.toast}
            onConsumeReturnState={handleConsumeOwnerReturnState}
            isLoadingPlaces={isPlacesLoading}
            loadPlacesError={placesError}
            onRetryPlaces={loadPlaces}
            isDesktopSidebarOpen={ownerDesktopSidebarOpen}
            onCloseDesktopSidebar={() => setOwnerDesktopSidebarOpen(false)}
            isMobileMenuOpen={ownerMobileDrawerOpen}
            onCloseMobileMenu={() => setOwnerMobileDrawerOpen(false)}
          />
        ) : currentPage === 'admin' ? (
          <AdminDashboardPage
            onNavigate={handleNavigate}
            onOpenAudit={(place, mode, returnTab) =>
              handleNavigate('admin-audit', { place, mode, returnTab })
            }
            initialTab={adminReturnState.tab}
            returnToast={adminReturnState.toast}
            onConsumeReturnState={handleConsumeAdminReturnState}
            isDesktopSidebarOpen={adminDesktopSidebarOpen}
            onCloseDesktopSidebar={() => setAdminDesktopSidebarOpen(false)}
            isMobileMenuOpen={adminMobileDrawerOpen}
            onCloseMobileMenu={() => setAdminMobileDrawerOpen(false)}
          />
        ) : currentPage === 'admin-audit' ? (
          <AdminAuditPage
            key={adminAuditContext?.place?.id || 'empty'}
            auditContext={adminAuditContext}
            onBack={(returnTab) =>
              handleNavigate('admin', {
                tab: returnTab || adminAuditContext?.returnTab || 'approval-tempat',
              })
            }
            onSelectPlace={handleSelectPlace}
            onModerationComplete={({ updatedPlace, returnTab, toastMessage }) => {
              if (updatedPlace?.id) {
                handlePlaceUpdated(updatedPlace);
              }
              loadPlaces();
              handleNavigate('admin', {
                tab: returnTab || 'approval-tempat',
                toast: toastMessage || 'Keputusan moderasi berhasil disimpan.',
              });
            }}
          />
        ) : currentPage === 'partnership' || currentPage === 'ajukan-bisnis' ? (
          <PartnershipPage
            places={places}
            onNavigate={handleNavigate}
            isLoading={isPlacesLoading}
            loadError={placesError}
            onRetry={loadPlaces}
            onRefreshNotifications={fetchUserNotifications}
          />
        ) : currentPage === 'login' || currentPage === 'register' ? (
          <AuthPage
            initialMode={currentPage === 'register' ? 'register' : 'login'}
            onNavigate={handleNavigate}
            requiredNotice={authNotice}
            successNotice={authSuccessNotice}
          />
        ) : currentPage === 'reset-password' ? (
          <ResetPasswordPage
            initialEmail={resetPasswordContext.email}
            returnTo={resetPasswordContext.returnTo}
            onNavigate={handleNavigate}
            onResetSuccess={(message) =>
              performNavigate('login', { successNotice: message })
            }
          />
        ) : null}
        </Suspense>
      </main>

      {/* 3. REUSABLE FOOTER (Disembunyikan pada Halaman Login, Register, Portal Owner, Dashboard Admin, Audit & Edit Tempat) */}
      {!isAuthPage &&
        !isOwnerDashboardPage &&
        !isAdminDashboardPage &&
        !isAdminAuditPage &&
        !isEditPlacePage && (
        <Footer
          onNavigate={handleNavigate}
          onOpenPartnershipModal={() => setPartnershipModalOpen(true)}
        />
      )}

      <Suspense fallback={null}>
        {favoritesDrawerOpen && (
          <FavoritesDrawer
            isOpen={favoritesDrawerOpen}
            onClose={() => setFavoritesDrawerOpen(false)}
            favorites={favorites}
            places={places}
            onRemoveFavorite={handleRemoveFavorite}
            onClearFavorites={handleClearFavorites}
            onSelectPlace={(place) => {
              handleSelectPlace(place);
              setFavoritesDrawerOpen(false);
            }}
          />
        )}

        {notificationDrawerOpen && (
          <NotificationDrawer
            isOpen={notificationDrawerOpen}
            onClose={() => setNotificationDrawerOpen(false)}
            notifications={notifications}
            onMarkAllAsRead={handleMarkAllNotificationsRead}
            onMarkAsRead={handleMarkNotificationAsRead}
            onDeleteNotification={handleDeleteNotification}
            onClearAllNotifications={handleClearAllNotifications}
            onClearNotifications={handleMarkAllNotificationsRead}
            onNavigate={handleNavigate}
          />
        )}

        {selectedPlaceForModal && (
          <PlaceDetailModal
            place={selectedPlaceForModal}
            onClose={() => setSelectedPlaceForModal(null)}
            onInviteClick={(place) => setInviteModalPlace(place)}
          />
        )}

        {inviteModalPlace && (
          <InviteModal
            place={inviteModalPlace}
            onClose={() => setInviteModalPlace(null)}
          />
        )}

        {locationModalOpen && (
          <LocationModal
            isOpen={locationModalOpen}
            onClose={() => setLocationModalOpen(false)}
            userLocation={userLocation}
            onSelectLocation={setUserLocation}
          />
        )}

        {authAlertOpen && (
          <AuthAlertModal
            isOpen={authAlertOpen}
            onClose={() => setAuthAlertOpen(false)}
            onNavigate={handleNavigate}
          />
        )}

        {partnershipModalOpen && (
          <PartnershipPromptModal
            isOpen={partnershipModalOpen}
            onClose={() => setPartnershipModalOpen(false)}
            onSelectChoice={handlePartnershipModalChoice}
          />
        )}

        {currentPage === 'detail' && detailSearchOpen && (
          <ExploreSearchModal
            isOpen={detailSearchOpen}
            onClose={() => setDetailSearchOpen(false)}
            initialQuery=""
            isDesktop={isDesktop}
            userLocation={userLocation}
            suggestedPlaces={places}
            onSubmitQuery={(nextQuery) => {
              setDetailSearchOpen(false);
              handleNavigate('explore', { query: nextQuery, category: 'all' });
            }}
            onSelectPlace={(chosenPlace) => {
              setDetailSearchOpen(false);
              handleSelectPlace(chosenPlace);
            }}
          />
        )}

        {currentPage === 'detail' && detailAiOpen && (
          <ExploreAiModal
            isOpen={detailAiOpen}
            onClose={() => setDetailAiOpen(false)}
            isDesktop={isDesktop}
            userLocation={userLocation}
            initialResult={detailAiResult}
            onResultReady={setDetailAiResult}
            onSelectPlace={(chosenPlace) => {
              setDetailAiOpen(false);
              handleSelectPlace(chosenPlace);
            }}
            onShowOnMap={() => {
              setDetailAiOpen(false);
              handleNavigate('explore');
            }}
          />
        )}
      </Suspense>

      <ConfirmLeaveDialog
        dialogState={leaveDialogState}
        onStay={handleStayOnPlaceForm}
        onLeave={handleConfirmLeavePlaceForm}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <AppContent />
      </LocationProvider>
    </AuthProvider>
  );
}
