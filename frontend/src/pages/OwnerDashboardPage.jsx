import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import OwnerDashboardHero from '../components/owner/OwnerDashboardHero';
import OwnerEditPlacesTab from '../components/owner/OwnerEditPlacesTab';
import OwnerMenuTab from '../components/owner/OwnerMenuTab';
import OwnerOverviewTab from '../components/owner/OwnerOverviewTab';
import OwnerPromotionsTab from '../components/owner/OwnerPromotionsTab';
import OwnerReservationTab from '../components/owner/OwnerReservationTab';
import OwnerReviewsInsightTab from '../components/owner/OwnerReviewsInsightTab';
import OwnerStatCards from '../components/owner/OwnerStatCards';
import OwnerSupportTab from '../components/owner/OwnerSupportTab';
import { useAuth } from '../context/useAuth';
import { api } from '../lib/api';

const OWNER_TABS = [
  { id: 'ringkasan', label: 'Ringkasan', icon: 'space_dashboard' },
  { id: 'profil', label: 'Edit Profil Bisnis', icon: 'edit_square' },
  { id: 'menu', label: 'Kelola Daftar Menu', icon: 'restaurant_menu' },
  { id: 'reservasi', label: 'Reservasi Meja', icon: 'event_seat' },
  { id: 'ulasan', label: 'Ulasan & AI Insight', icon: 'reviews' },
  { id: 'promosi', label: 'Promosi Banner', icon: 'campaign' },
  { id: 'operasional', label: 'Bantuan', icon: 'support_agent' },
];

export default function OwnerDashboardPage({
  places = [],
  onNavigate,
  onSelectPlace,
  onPlaceUpdated,
  currentUser,
  selectedPlace,
  initialTab = null,
  returnToast = '',
  onConsumeReturnState = null,
  isDesktopSidebarOpen = true,
  onCloseDesktopSidebar,
  isMobileMenuOpen = false,
  onCloseMobileMenu,
}) {
  const { updateUserData } = useAuth();
  const [userPlaces, setUserPlaces] = useState([]);
  const [isLoadingUserPlaces, setIsLoadingUserPlaces] = useState(true);
  const [userPlacesError, setUserPlacesError] = useState(null);
  const [roleNotice, setRoleNotice] = useState('');

  const [activePlaceId, setActivePlaceId] = useState(selectedPlace?.id || null);
  const [activeTab, setActiveTab] = useState(() => initialTab || 'ringkasan');
  const [toastMessage, setToastMessage] = useState(() => returnToast || '');

  const [reservations, setReservations] = useState([]);
  const [isLoadingReservations, setIsLoadingReservations] = useState(false);
  const [reservationsError, setReservationsError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [reservationSummary, setReservationSummary] = useState({
    total: 0,
    confirmed: 0,
  });
  const [updatingReservationId, setUpdatingReservationId] = useState(null);

  const [placeReviews, setPlaceReviews] = useState([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [reviewsError, setReviewsError] = useState(null);
  const [reviewsRefreshTick, setReviewsRefreshTick] = useState(0);

  const [placePromotions, setPlacePromotions] = useState([]);
  const [isLoadingPromotions, setIsLoadingPromotions] = useState(false);
  const [promotionsError, setPromotionsError] = useState(null);
  const [promotionsRefreshTick, setPromotionsRefreshTick] = useState(0);

  const [insightByPlaceId, setInsightByPlaceId] = useState({});
  const [isLoadingInsight, setIsLoadingInsight] = useState(false);
  const [insightError, setInsightError] = useState(null);
  const [cooldownUntilByPlaceId, setCooldownUntilByPlaceId] = useState({});
  const [cooldownRemainingSec, setCooldownRemainingSec] = useState(0);

  const tabRefs = useRef({});
  const toastTimerRef = useRef(null);
  const tabBaseId = useId();

  const currentUserId = currentUser?.id;
  const isAdminActor = ['admin', 'super_admin'].includes(
    String(currentUser?.role || '').toLowerCase(),
  );

  const fetchUserPlaces = useCallback(async () => {
    if (!currentUserId) {
      return [];
    }
    const myPlaces = await api.getMyPlaces(currentUserId);
    if (Array.isArray(myPlaces) && myPlaces.length > 0) {
      return myPlaces;
    }
    return places.filter(
      (p) =>
        String(p.added_by) === String(currentUserId) ||
        String(p.owner_id) === String(currentUserId),
    );
  }, [currentUserId, places]);

  const loadUserPlaces = useCallback(() => {
    setIsLoadingUserPlaces(true);
    setUserPlacesError(null);
    fetchUserPlaces()
      .then((list) => {
        setUserPlaces(Array.isArray(list) ? list : []);
      })
      .catch((err) => {
        setUserPlacesError(
          err?.message || 'Gagal memuat daftar tempat kelolaan dari server.',
        );
        setUserPlaces([]);
      })
      .finally(() => {
        setIsLoadingUserPlaces(false);
      });
  }, [fetchUserPlaces]);

  useEffect(() => {
    let active = true;
    fetchUserPlaces()
      .then((list) => {
        if (!active) return;
        setUserPlaces(Array.isArray(list) ? list : []);
        setUserPlacesError(null);
      })
      .catch((err) => {
        if (!active) return;
        setUserPlacesError(
          err?.message || 'Gagal memuat daftar tempat kelolaan dari server.',
        );
        setUserPlaces([]);
      })
      .finally(() => {
        if (active) setIsLoadingUserPlaces(false);
      });
    return () => {
      active = false;
    };
  }, [fetchUserPlaces]);

  const partnerPlaces = useMemo(
    () =>
      userPlaces.filter((p) => {
        const isOwnerOrCreator =
          String(p.added_by) === String(currentUserId) ||
          String(p.owner_id) === String(currentUserId);
        const hasPartnership =
          (Boolean(p.is_partner) ||
            p.partnership_status === 'approved' ||
            p.partnership_status === 'pending') &&
          p.partnership_status !== 'none';
        return isOwnerOrCreator && hasPartnership;
      }),
    [userPlaces, currentUserId],
  );

  useEffect(() => {
    if (
      !isAdminActor &&
      !isLoadingUserPlaces &&
      !userPlacesError &&
      currentUserId &&
      partnerPlaces.length === 0
    ) {
      api
        .verifyAndSyncOwnerRole()
        .then((res) => {
          if (res?.reverted) {
            updateUserData({ role: 'MAHASISWA' });
            setRoleNotice(
              'Role akun Anda disesuaikan kembali menjadi Mahasiswa karena belum ada tempat mitra aktif.',
            );
          }
        })
        .catch(() => {});
    }
  }, [
    isAdminActor,
    isLoadingUserPlaces,
    userPlacesError,
    partnerPlaces.length,
    currentUserId,
    updateUserData,
  ]);

  const currentPlace =
    partnerPlaces.find((p) => String(p.id) === String(activePlaceId)) ||
    (selectedPlace &&
    partnerPlaces.some((p) => String(p.id) === String(selectedPlace.id))
      ? selectedPlace
      : null) ||
    partnerPlaces[0] ||
    null;

  const currentPlaceId = currentPlace?.id || '';

  const loadOwnerReservations = useCallback(
    (signal) => {
      if (!currentPlaceId) {
        return;
      }
      setIsLoadingReservations(true);
      setReservationsError(null);
      api
        .getPlaceReservations(currentPlaceId, {
          status: statusFilter,
          date: dateFilter,
          signal,
        })
        .then((data) => {
          const list = Array.isArray(data) ? data : [];
          setReservations(list);
          if (statusFilter === 'ALL' && !dateFilter) {
            setReservationSummary({
              total: list.length,
              confirmed: list.filter(
                (r) => String(r.status || '').toUpperCase() === 'CONFIRMED',
              ).length,
            });
          }
        })
        .catch((err) => {
          if (err?.name === 'AbortError') return;
          setReservationsError(
            err?.message || 'Gagal mengambil data reservasi dari server.',
          );
        })
        .finally(() => {
          if (!signal?.aborted) {
            setIsLoadingReservations(false);
          }
        });
    },
    [currentPlaceId, statusFilter, dateFilter],
  );

  useEffect(() => {
    if (!currentPlaceId) {
      return undefined;
    }
    const controller = new AbortController();
    api
      .getPlaceReservations(currentPlaceId, {
        status: statusFilter,
        date: dateFilter,
        signal: controller.signal,
      })
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setReservations(list);
        setReservationsError(null);
        if (statusFilter === 'ALL' && !dateFilter) {
          setReservationSummary({
            total: list.length,
            confirmed: list.filter(
              (r) => String(r.status || '').toUpperCase() === 'CONFIRMED',
            ).length,
          });
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setReservationsError(
          err?.message || 'Gagal mengambil data reservasi dari server.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingReservations(false);
        }
      });
    return () => controller.abort();
  }, [currentPlaceId, statusFilter, dateFilter]);

  useEffect(() => {
    if (!currentPlaceId || activeTab !== 'ulasan') {
      return undefined;
    }
    const controller = new AbortController();
    setIsLoadingReviews(true);
    setReviewsError(null);
    api
      .getPlaceReviews(currentPlaceId, { signal: controller.signal })
      .then((data) => {
        setPlaceReviews(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setReviewsError(err?.message || 'Gagal memuat ulasan pengunjung.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingReviews(false);
        }
      });
    return () => controller.abort();
  }, [currentPlaceId, activeTab, reviewsRefreshTick]);

  useEffect(() => {
    if (!currentPlaceId || activeTab !== 'promosi') {
      return undefined;
    }
    const controller = new AbortController();
    setIsLoadingPromotions(true);
    setPromotionsError(null);
    api
      .getPlacePromotions(currentPlaceId, { signal: controller.signal })
      .then((data) => {
        setPlacePromotions(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setPromotionsError(err?.message || 'Gagal memuat riwayat promosi banner.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingPromotions(false);
        }
      });
    return () => controller.abort();
  }, [currentPlaceId, activeTab, promotionsRefreshTick]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 3500);
  }, []);

  const requestReviewInsight = useCallback(
    async ({ forceRefresh = false, signal } = {}) => {
      if (!currentPlaceId) return;
      setIsLoadingInsight(true);
      setInsightError(null);
      try {
        const res = await api.getPlaceReviewInsight(currentPlaceId, {
          forceRefresh,
          signal,
        });
        if (signal?.aborted) return;
        setInsightByPlaceId((prev) => ({
          ...prev,
          [currentPlaceId]: res,
        }));
        const remainSec = Number(res?.meta?.cooldownRemainingSec) || 0;
        setCooldownUntilByPlaceId((prev) => ({
          ...prev,
          [currentPlaceId]: remainSec > 0 ? Date.now() + remainSec * 1000 : 0,
        }));
        if (forceRefresh && res?.meta?.cached === false) {
          showToast('Analisis AI Review Insight berhasil diperbarui.');
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
        const remainSec = Number(err?.data?.cooldownRemainingSec) || 0;
        if (remainSec > 0) {
          setCooldownUntilByPlaceId((prev) => ({
            ...prev,
            [currentPlaceId]: Date.now() + remainSec * 1000,
          }));
          showToast(err?.message || `Mohon tunggu ${remainSec} detik.`);
        } else {
          setInsightError(
            err?.message || 'Gagal memuat analisis AI Review Insight.',
          );
        }
      } finally {
        if (!signal?.aborted) {
          setIsLoadingInsight(false);
        }
      }
    },
    [currentPlaceId, showToast],
  );

  useEffect(() => {
    if (!currentPlaceId || activeTab !== 'ulasan') {
      return undefined;
    }
    const controller = new AbortController();
    requestReviewInsight({ forceRefresh: false, signal: controller.signal });
    return () => controller.abort();
  }, [currentPlaceId, activeTab, requestReviewInsight]);

  useEffect(() => {
    const targetUntil = cooldownUntilByPlaceId[currentPlaceId] || 0;
    const syncRemaining = () => {
      const remain = Math.max(0, Math.ceil((targetUntil - Date.now()) / 1000));
      setCooldownRemainingSec(remain);
      return remain;
    };
    const initial = syncRemaining();
    if (initial <= 0) {
      return undefined;
    }
    const timer = setInterval(() => {
      const next = syncRemaining();
      if (next <= 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownUntilByPlaceId, currentPlaceId]);

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCloseMobileMenu?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen, onCloseMobileMenu]);

  const handlePlaceSaved = useCallback(
    (updatedPlace) => {
      if (!updatedPlace?.id) return;
      setUserPlaces((prev) =>
        prev.map((item) =>
          String(item.id) === String(updatedPlace.id) ? updatedPlace : item,
        ),
      );
      onPlaceUpdated?.(updatedPlace);
    },
    [onPlaceUpdated],
  );

  const handleUpdateReservationStatus = async (resId, nextStatus) => {
    if (!currentPlace?.id || !resId) return;
    const normalizedNext = String(nextStatus).toUpperCase();
    setUpdatingReservationId(resId);
    try {
      const updated = await api.updateReservationStatus(
        currentPlace.id,
        resId,
        normalizedNext,
      );
      const prevItem = reservations.find((item) => item.id === resId);
      const prevStatus = String(prevItem?.status || '').toUpperCase();
      if (prevStatus && prevStatus !== normalizedNext) {
        const confirmedDelta =
          normalizedNext === 'CONFIRMED' ? 1 : prevStatus === 'CONFIRMED' ? -1 : 0;
        if (confirmedDelta !== 0) {
          setReservationSummary((summary) => ({
            ...summary,
            confirmed: Math.max(0, summary.confirmed + confirmedDelta),
          }));
        }
      }
      setReservations((prev) => {
        const nextList = prev.map((item) =>
          item.id === resId ? updated : item,
        );
        if (statusFilter !== 'ALL') {
          return nextList.filter(
            (item) => String(item.status).toUpperCase() === statusFilter,
          );
        }
        return nextList;
      });
      showToast(
        normalizedNext === 'COMPLETED'
          ? 'Reservasi ditandai selesai di database.'
          : normalizedNext === 'CANCELLED'
            ? 'Reservasi telah dibatalkan di database.'
            : 'Status reservasi dipulihkan menjadi Menunggu Hadir.',
      );
    } catch (err) {
      const msg = err?.message || 'Gagal memperbarui status reservasi.';
      showToast(msg);
    } finally {
      setUpdatingReservationId(null);
    }
  };

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    onCloseMobileMenu?.();
    const el = tabRefs.current[tabId];
    if (el?.scrollIntoView) {
      el.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        container: 'nearest',
      });
    }
  };

  const handleEditPlaceFromCard = useCallback(
    (place) => {
      if (!place || !onNavigate) return;
      if (place.id) {
        setActivePlaceId(place.id);
      }
      onCloseMobileMenu?.();
      onNavigate('edit-tempat', {
        place,
        returnPage: 'owner-dashboard',
        returnTab: 'profil',
      });
    },
    [onCloseMobileMenu, onNavigate],
  );

  const handleViewPlaceDetail = useCallback(
    (place) => {
      if (!place) return;
      onSelectPlace?.(place);
      onNavigate?.('detail');
    },
    [onNavigate, onSelectPlace],
  );

  useEffect(() => {
    if (!initialTab && !returnToast) return undefined;
    if (initialTab) {
      setActiveTab(initialTab);
    }
    if (returnToast) {
      setToastMessage(returnToast);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setToastMessage('');
      }, 3600);
    }
    onConsumeReturnState?.();
    return undefined;
  }, [initialTab, returnToast, onConsumeReturnState]);

  const handleTabKeyDown = (e, index) => {
    let nextIndex = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      nextIndex = (index + 1) % OWNER_TABS.length;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + OWNER_TABS.length) % OWNER_TABS.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = OWNER_TABS.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const targetTab = OWNER_TABS[nextIndex];
      handleSelectTab(targetTab.id);
      tabRefs.current[targetTab.id]?.focus();
    }
  };

  const activeTabMeta = OWNER_TABS.find((t) => t.id === activeTab) || OWNER_TABS[0];
  const reservationsBadgeCount = reservationSummary.total || reservations.length;

  const renderNavButtons = (isDrawer = false) =>
    OWNER_TABS.map((tab, index) => {
      const isSelected = activeTab === tab.id;
      const tabDomId = `${tabBaseId}-tab-${tab.id}`;
      return (
        <button
          key={tab.id}
          ref={!isDrawer ? (node) => { tabRefs.current[tab.id] = node; } : undefined}
          id={!isDrawer ? tabDomId : undefined}
          type="button"
          role={!isDrawer ? 'tab' : undefined}
          aria-selected={!isDrawer ? (isSelected ? 'true' : 'false') : undefined}
          aria-current={isDrawer && isSelected ? 'page' : undefined}
          tabIndex={!isDrawer ? (isSelected ? 0 : -1) : undefined}
          onClick={() => handleSelectTab(tab.id)}
          onKeyDown={!isDrawer ? (e) => handleTabKeyDown(e, index) : undefined}
          className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl text-xs text-left flex items-center justify-between gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            isSelected
              ? 'bg-inverse-surface text-inverse-on-surface font-bold shadow-xs'
              : 'text-charcoal-subtle hover:text-on-surface hover:bg-surface-container font-semibold'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              {tab.icon}
            </span>
            <span className="truncate">{tab.label}</span>
          </span>
          {tab.id === 'reservasi' && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${
                isSelected
                  ? 'bg-primary-container text-on-primary-fixed'
                  : 'bg-surface-container text-on-surface border border-border-hairline'
              }`}
            >
              {reservationsBadgeCount}
            </span>
          )}
        </button>
      );
    });

  return (
    <div className="min-h-screen bg-surface flex-1 flex flex-col">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-4 sm:right-6 z-50 max-w-sm bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-semibold border border-white/10"
        >
          <span className="material-symbols-outlined text-[18px] text-primary-container shrink-0" aria-hidden="true">
            info
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi Portal Owner"
        >
          <button
            type="button"
            aria-label="Tutup menu Portal Owner"
            onClick={() => onCloseMobileMenu?.()}
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-surface-card border-r border-border-hairline shadow-2xl flex flex-col overscroll-contain">
            <div className="px-4 py-3.5 border-b border-border-hairline flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-subtle block">
                  Portal Owner
                </span>
                <span className="text-sm font-extrabold text-on-surface truncate block">
                  {currentPlace?.name || 'Pengelolaan Tempat'}
                </span>
              </div>
              <button
                type="button"
                aria-label="Tutup panel menu"
                onClick={() => onCloseMobileMenu?.()}
                className="min-w-11 min-h-11 rounded-xl hover:bg-surface-container text-on-surface flex items-center justify-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
              </button>
            </div>

            <nav aria-label="Menu pengelolaan Portal Owner" className="p-3 flex-1 overflow-y-auto flex flex-col gap-1">
              {partnerPlaces.length > 0 ? (
                renderNavButtons(true)
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobileMenu?.();
                    onNavigate?.('profile', { tab: 'kemitraan' });
                  }}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl text-xs font-bold text-on-surface hover:bg-surface-container flex items-center gap-2.5 text-left"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
                  <span>Kembali ke Profil</span>
                </button>
              )}
            </nav>
          </aside>
        </div>
      )}

      {isLoadingUserPlaces || userPlacesError || partnerPlaces.length === 0 ? (
        <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 md:py-10 flex flex-col gap-6">
          {roleNotice && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-amber-700 text-[20px]" aria-hidden="true">
                  info
                </span>
                <span>{roleNotice}</span>
              </div>
              <button
                type="button"
                aria-label="Tutup pemberitahuan peran"
                onClick={() => setRoleNotice('')}
                className="min-w-[44px] min-h-[44px] text-amber-800 hover:text-amber-950 rounded-xl flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>
          )}

          {isLoadingUserPlaces ? (
            <div className="flex flex-col gap-6" aria-busy="true" aria-label="Memuat Portal Owner">
              <div className="h-36 rounded-3xl bg-surface-container animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-20 rounded-2xl bg-surface-container animate-pulse" />
                <div className="h-20 rounded-2xl bg-surface-container animate-pulse" />
                <div className="h-20 rounded-2xl bg-surface-container animate-pulse" />
                <div className="h-20 rounded-2xl bg-surface-container animate-pulse" />
              </div>
              <div className="h-64 rounded-3xl bg-surface-container animate-pulse" />
            </div>
          ) : userPlacesError ? (
            <div
              role="alert"
              className="bg-surface-card rounded-3xl p-8 md:p-12 border border-border-hairline flex flex-col items-center justify-center text-center max-w-xl mx-auto my-8 gap-3"
            >
              <div className="w-14 h-14 rounded-2xl bg-red-50 text-error flex items-center justify-center">
                <span className="material-symbols-outlined text-[30px]" aria-hidden="true">error</span>
              </div>
              <h1 className="text-lg font-extrabold text-on-surface">
                Gagal Memuat Portal Owner
              </h1>
              <p className="text-xs sm:text-sm text-charcoal-subtle max-w-md">
                {userPlacesError}
              </p>
              <button
                type="button"
                onClick={loadUserPlaces}
                className="min-h-[44px] mt-2 px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-fixed hover:bg-accent-hover text-xs font-bold inline-flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
                <span>Coba Lagi</span>
              </button>
            </div>
          ) : (
            <div className="bg-surface-card rounded-3xl p-8 md:p-12 border border-border-hairline flex flex-col items-center justify-center text-center max-w-2xl mx-auto my-8">
              <div className="w-14 h-14 rounded-2xl bg-primary-container text-on-primary-fixed flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-[30px]" aria-hidden="true">storefront</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-on-surface tracking-tight mb-2">
                Belum Ada Tempat Terdaftar Sebagai Mitra
              </h1>
              <p className="text-xs sm:text-sm text-charcoal-subtle max-w-md mb-6 leading-relaxed">
                Portal ini digunakan untuk mengelola profil bisnis, menu, dan reservasi tempat yang berstatus Mitra Resmi pNongki!.
              </p>
              <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('partnership-modal')}
                  className="min-h-[44px] w-full sm:w-auto px-6 py-3 rounded-xl bg-primary-container text-on-primary-fixed text-xs sm:text-sm font-bold hover:bg-accent-hover transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">handshake</span>
                  <span>Ajukan Kemitraan Bisnis</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('explore')}
                  className="min-h-[44px] w-full sm:w-auto px-6 py-3 rounded-xl border border-border-hairline hover:border-on-surface text-on-surface text-xs sm:text-sm font-bold transition-colors bg-surface-card"
                >
                  Jelajahi Direktori Tempat
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row items-stretch">
          {isDesktopSidebarOpen && (
            <aside
              aria-label="Navigasi Portal Owner"
              className="hidden lg:flex lg:flex-col w-[264px] shrink-0 bg-surface-card border-r border-border-hairline"
            >
              <div className="sticky top-20 h-[calc(100vh-5rem)] flex flex-col">
                <div className="px-4 py-4 border-b border-border-hairline flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-subtle block">
                      Menu Pengelolaan
                    </span>
                    <span className="text-xs font-extrabold text-on-surface truncate block mt-0.5">
                      {currentPlace?.name || 'Portal Owner'}
                    </span>
                  </div>
                  {onCloseDesktopSidebar && (
                    <button
                      type="button"
                      onClick={onCloseDesktopSidebar}
                      aria-label="Tutup panel samping"
                      title="Tutup panel samping"
                      className="min-w-11 min-h-11 rounded-xl hover:bg-surface-container text-charcoal-subtle hover:text-on-surface flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        left_panel_close
                      </span>
                    </button>
                  )}
                </div>
                <div
                  role="tablist"
                  aria-orientation="vertical"
                  aria-label="Menu pengelolaan Portal Owner"
                  className="p-3 flex-1 overflow-y-auto flex flex-col gap-1"
                >
                  {renderNavButtons(false)}
                </div>
              </div>
            </aside>
          )}

          <div className="flex-1 min-w-0 py-6 sm:py-8 md:py-10">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
              {roleNotice && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-amber-700 text-[20px]" aria-hidden="true">
                      info
                    </span>
                    <span>{roleNotice}</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Tutup pemberitahuan peran"
                    onClick={() => setRoleNotice('')}
                    className="min-w-[44px] min-h-[44px] text-amber-800 hover:text-amber-950 rounded-xl flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                  </button>
                </div>
              )}

              {activeTab !== 'profil' && (
                <OwnerDashboardHero
                  onNavigate={onNavigate}
                  onSelectPlace={onSelectPlace}
                  currentPlace={currentPlace}
                  partnerPlaces={partnerPlaces}
                  activePlaceId={currentPlaceId}
                  setActivePlaceId={setActivePlaceId}
                />
              )}

              <OwnerStatCards
                currentPlace={currentPlace}
                reservations={reservations}
                pendingCount={reservationSummary.confirmed}
                activeTab={activeTab}
              />

              <div
                role="tabpanel"
                aria-labelledby={`${tabBaseId}-tab-${activeTabMeta.id}`}
                tabIndex={0}
                className="focus:outline-none"
              >
                {activeTab === 'ringkasan' && (
                  <OwnerOverviewTab
                    currentPlace={currentPlace}
                    reservations={reservations}
                    setActiveTab={handleSelectTab}
                  />
                )}

                {activeTab === 'profil' && (
                  <OwnerEditPlacesTab
                    partnerPlaces={partnerPlaces}
                    activePlaceId={currentPlaceId}
                    onEditPlace={handleEditPlaceFromCard}
                    onViewDetail={handleViewPlaceDetail}
                  />
                )}

                {activeTab === 'menu' && (
                  <OwnerMenuTab
                    key={currentPlace?.id}
                    currentPlace={currentPlace}
                    onPlaceSaved={handlePlaceSaved}
                    showToast={showToast}
                  />
                )}

                {activeTab === 'reservasi' && (
                  <OwnerReservationTab
                    currentPlace={currentPlace}
                    reservations={reservations}
                    isLoadingReservations={isLoadingReservations}
                    reservationsError={reservationsError}
                    statusFilter={statusFilter}
                    dateFilter={dateFilter}
                    onChangeStatusFilter={setStatusFilter}
                    onChangeDateFilter={setDateFilter}
                    onResetFilters={() => {
                      setStatusFilter('ALL');
                      setDateFilter('');
                    }}
                    updatingReservationId={updatingReservationId}
                    loadOwnerReservations={() => loadOwnerReservations()}
                    handleUpdateReservationStatus={handleUpdateReservationStatus}
                  />
                )}

                {activeTab === 'ulasan' && (
                  <OwnerReviewsInsightTab
                    key={currentPlaceId}
                    currentPlace={currentPlace}
                    reviews={placeReviews}
                    isLoadingReviews={isLoadingReviews}
                    reviewsError={reviewsError}
                    onReloadReviews={() => setReviewsRefreshTick((n) => n + 1)}
                    onReviewReplied={(updatedReview) => {
                      if (!updatedReview?.id) return;
                      setPlaceReviews((prev) =>
                        prev.map((item) =>
                          item.id === updatedReview.id ? updatedReview : item,
                        ),
                      );
                    }}
                    insight={insightByPlaceId[currentPlaceId] || null}
                    isLoadingInsight={isLoadingInsight}
                    insightError={insightError}
                    cooldownRemainingSec={cooldownRemainingSec}
                    onRequestInsight={({ forceRefresh }) =>
                      requestReviewInsight({ forceRefresh })
                    }
                    showToast={showToast}
                  />
                )}

                {activeTab === 'promosi' && (
                  <OwnerPromotionsTab
                    key={currentPlaceId}
                    currentPlace={currentPlace}
                    promotions={placePromotions}
                    isLoadingPromotions={isLoadingPromotions}
                    promotionsError={promotionsError}
                    onReloadPromotions={() =>
                      setPromotionsRefreshTick((n) => n + 1)
                    }
                    onPromotionCreated={(createdPromo) => {
                      if (!createdPromo?.id) return;
                      setPlacePromotions((prev) => [createdPromo, ...prev]);
                    }}
                    showToast={showToast}
                  />
                )}

                {activeTab === 'operasional' && <OwnerSupportTab />}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
