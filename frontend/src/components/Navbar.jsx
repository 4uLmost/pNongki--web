import React, { useState, useEffect, useRef } from 'react';

export default function Navbar({
  currentPage,
  onNavigate,
  onBack,
  subPageHeader = null,
  onOpenDetailSearch,
  onOpenDetailAi,
  favoritesCount = 0,
  notificationsCount = 0,
  onOpenFavorites,
  onOpenNotifications,
  onLogout,
  currentUser = null,
  onOpenPartnershipModal,
}) {
  const isDetailPage = currentPage === 'detail';
  const isWriteReviewPage = currentPage === 'tulis-ulasan';
  const simplifiedHeader = isWriteReviewPage
    ? {
        title: 'Tulis Ulasan',
        onBack: () => (onBack ? onBack() : onNavigate('detail')),
      }
    : subPageHeader || null;
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const dropdownRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const mobileMenuBtnRef = useRef(null);

  const userAvatarUrl = !avatarLoadError ? (currentUser?.avatarUrl || currentUser?.avatar_url || null) : null;

  useEffect(() => {
    setAvatarLoadError(false);
  }, [currentUser?.avatarUrl, currentUser?.avatar_url]);

  const userInitials = currentUser?.name
    ? currentUser.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'AU';
  const userName = currentUser?.name || currentUser?.full_name || 'Anak Ulama';
  const userEmail = currentUser?.email || 'user@pnongki.id';
  const cleanEmail = (currentUser?.email || '').toLowerCase().trim();
  const isSuperAdminUser = currentUser?.role === 'super_admin' || cleanEmail === 'superadmin@admin.pnongki';
  const isAdminUser = isSuperAdminUser || currentUser?.role === 'admin' || cleanEmail.includes('@admin.pnongki');

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    }

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);
  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const handleClickOutside = (event) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target)) {
        setIsMobileMenuOpen(false);
      }
    };

    const handleMenuKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false);
        mobileMenuBtnRef.current?.focus();
        return;
      }

      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      const items = Array.from(
        mobileMenuRef.current?.querySelectorAll('[role="menuitem"]') || [],
      ).filter((item) => !item.disabled);
      if (items.length === 0) return;

      event.preventDefault();
      const currentIdx = items.indexOf(document.activeElement);
      let nextIdx = 0;
      if (event.key === 'ArrowDown') {
        nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % items.length;
      } else if (event.key === 'ArrowUp') {
        nextIdx = currentIdx <= 0 ? items.length - 1 : currentIdx - 1;
      } else if (event.key === 'End') {
        nextIdx = items.length - 1;
      }
      items[nextIdx]?.focus();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleMenuKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleMenuKeyDown);
    };
  }, [isMobileMenuOpen]);

  const mobileNavItems = [
    { id: 'beranda', label: 'Beranda', icon: 'home', active: currentPage === 'beranda' },
    {
      id: 'explore',
      label: 'Explore',
      icon: 'explore',
      active: currentPage === 'explore' || currentPage === 'detail',
    },
    {
      id: 'feeds',
      label: 'Feeds',
      icon: 'dynamic_feed',
      active: currentPage === 'feeds' || currentPage === 'feed',
    },
    {
      id: 'tambah-tempat',
      label: 'Tambah',
      ariaLabel: 'Tambah Tempat',
      icon: 'add_circle',
      active: currentPage === 'tambah-tempat',
    },
  ];

  const hasMobileBadge = notificationsCount > 0 || favoritesCount > 0;

  return (
    <>
      <header className="fixed top-0 w-full z-50 bg-surface-card/95 backdrop-blur-md border-b border-border-hairline shadow-[0_1px_8px_rgba(0,0,0,0.03)]">
        <div
          className={`h-16 lg:h-20 max-w-[1440px] mx-auto px-3 sm:px-4 md:px-8 flex items-center justify-between ${
            isDetailPage || simplifiedHeader ? 'gap-2 sm:gap-3 lg:gap-4' : 'gap-4'
          }`}
        >
        {simplifiedHeader ? (
          simplifiedHeader.onToggleSidebar ? (
            <>
              <button
                type="button"
                onClick={simplifiedHeader.onToggleSidebar}
                aria-expanded={Boolean(simplifiedHeader.isSidebarOpen)}
                aria-label={simplifiedHeader.sidebarToggleLabel || 'Buka atau tutup sidebar'}
                title={simplifiedHeader.sidebarToggleLabel || 'Buka atau tutup sidebar'}
                className="min-w-11 min-h-11 px-2.5 sm:px-3 rounded-xl border border-border-hairline bg-surface hover:bg-surface-container text-on-surface text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  {simplifiedHeader.isSidebarOpen ? 'left_panel_close' : 'left_panel_open'}
                </span>
                <span className="hidden md:inline">Panel</span>
              </button>
              <span className="text-sm sm:text-base font-extrabold text-on-surface truncate">
                {simplifiedHeader.title}
              </span>
              <button
                type="button"
                onClick={simplifiedHeader.onBack}
                aria-label={`Kembali dari ${simplifiedHeader.title}`}
                className="min-w-11 min-h-11 px-2.5 sm:px-3.5 rounded-full hover:bg-surface-container text-on-surface flex items-center justify-center gap-1.5 text-sm font-bold shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  arrow_back
                </span>
                <span>Kembali</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={simplifiedHeader.onBack}
                aria-label={`Kembali dari ${simplifiedHeader.title}`}
                className="min-w-11 min-h-11 px-2 sm:px-3.5 rounded-full hover:bg-surface-container text-on-surface flex items-center justify-center gap-1.5 text-sm font-bold shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  arrow_back
                </span>
                <span>Kembali</span>
              </button>
              <span className="text-sm sm:text-base font-extrabold text-on-surface truncate">
                {simplifiedHeader.title}
              </span>
              {subPageHeader && <div className="w-11 shrink-0" aria-hidden="true" />}
            </>
          )
        ) : isDetailPage ? (
          <>
            <button
              type="button"
              onClick={() => (onBack ? onBack() : onNavigate('explore'))}
              aria-label="Kembali ke halaman sebelumnya"
              className="min-w-11 min-h-11 px-2 sm:px-3.5 rounded-full hover:bg-surface-container text-on-surface flex items-center justify-center gap-1.5 text-sm font-bold shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                arrow_back
              </span>
              <span className="hidden sm:inline">Kembali</span>
            </button>

            <div className="flex-1 min-w-0 max-w-2xl flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenDetailSearch}
                aria-label="Cari tempat nongkrong atau nugas"
                className="flex-1 min-w-0 min-h-11 px-3 sm:px-4 rounded-2xl border border-border-hairline bg-surface hover:border-outline-variant text-left flex items-center gap-2 shadow-2xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span
                  className="material-symbols-outlined text-[20px] text-primary shrink-0"
                  aria-hidden="true"
                >
                  search
                </span>
                <span className="text-xs sm:text-sm font-medium text-charcoal-subtle truncate">
                  Cari tempat nongkrong atau nugas...
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenDetailAi}
                aria-label="Tanya AI"
                title="Tanya AI"
                className="shrink-0 min-w-11 min-h-11 px-2.5 md:px-4 rounded-2xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span
                  className="material-symbols-outlined text-[19px] text-primary-container"
                  aria-hidden="true"
                >
                  assistant
                </span>
                <span className="hidden md:inline">Tanya AI</span>
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Logo Brand */}
            <button
              type="button"
              onClick={() => onNavigate('beranda')}
              className="flex items-center shrink-0 cursor-pointer text-left rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <img
                src="/pNongki-Logo.png"
                alt="pNongki!"
                className="h-6 sm:h-7 lg:h-8 w-auto object-contain"
              />
            </button>

            {/* Navigation Links */}
            <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-1">
              <button
                type="button"
                aria-current={currentPage === 'beranda' ? 'page' : undefined}
                onClick={() => onNavigate('beranda')}
                className={`px-3 lg:px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  currentPage === 'beranda'
                    ? 'bg-primary-container text-on-primary-fixed font-bold shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                Beranda
              </button>
              <button
                type="button"
                aria-current={currentPage === 'explore' ? 'page' : undefined}
                onClick={() => onNavigate('explore')}
                className={`px-3 lg:px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  currentPage === 'explore'
                    ? 'bg-primary-container text-on-primary-fixed font-bold shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                Explore
              </button>
              <button
                type="button"
                aria-current={currentPage === 'feeds' || currentPage === 'feed' ? 'page' : undefined}
                onClick={() => onNavigate('feeds')}
                className={`px-3 lg:px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  currentPage === 'feeds' || currentPage === 'feed'
                    ? 'bg-primary-container text-on-primary-fixed font-bold shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                Feeds
              </button>
              <button
                type="button"
                aria-current={currentPage === 'tambah-tempat' ? 'page' : undefined}
                onClick={() => onNavigate('tambah-tempat')}
                className={`px-3 lg:px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  currentPage === 'tambah-tempat'
                    ? 'bg-primary-container text-on-primary-fixed font-bold shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                }`}
              >
                Tambah Tempat
              </button>

              {/* Admin Dashboard Quick Link (Khusus Admin & Super Admin) */}
              {isAdminUser && (
                <button
                  type="button"
                  aria-current={currentPage === 'admin' ? 'page' : undefined}
                  onClick={() => onNavigate('admin')}
                  className={`ml-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors flex items-center gap-1.5 ${
                    currentPage === 'admin'
                      ? isSuperAdminUser
                        ? 'bg-inverse-surface text-primary-container shadow-xs font-extrabold'
                        : 'bg-primary text-white shadow-xs font-extrabold'
                      : isSuperAdminUser
                      ? 'bg-surface-container text-on-surface hover:bg-surface-container-high border border-border-hairline'
                      : 'bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {isSuperAdminUser ? 'shield_person' : 'admin_panel_settings'}
                  </span>
                  <span>{isSuperAdminUser ? 'Super Admin' : 'Admin Panel'}</span>
                </button>
              )}
            </nav>
          </>
        )}

        {/* Mobile Right Menu Dropdown */}
        {!subPageHeader && (
        <div className="relative lg:hidden" ref={mobileMenuRef}>
          <button
            ref={mobileMenuBtnRef}
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-haspopup="menu"
            aria-controls="mobile-account-menu"
            aria-label="Menu akun dan pintasan"
            className={`min-w-11 min-h-11 px-2.5 sm:px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              isMobileMenuOpen
                ? 'bg-inverse-surface text-inverse-on-surface border-inverse-surface'
                : 'bg-surface border-border-hairline hover:bg-surface-container text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isMobileMenuOpen ? 'close' : 'menu'}
            </span>
            <span className={isDetailPage ? 'hidden sm:inline' : ''}>Menu</span>
            {hasMobileBadge && !isMobileMenuOpen && (
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  notificationsCount > 0 ? 'bg-error' : 'bg-primary'
                }`}
                aria-hidden="true"
              />
            )}
          </button>

          {isMobileMenuOpen && (
            <div
              id="mobile-account-menu"
              role="menu"
              aria-label="Menu akun dan pintasan"
              className="absolute right-0 mt-2 w-64 max-w-[calc(100dvw-2rem)] bg-surface-card rounded-2xl shadow-xl border border-border-hairline py-2 z-50"
            >
              {currentUser && (
                <>
                  <div className="px-4 py-2 flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-primary-container text-on-primary-fixed font-extrabold text-xs flex items-center justify-center shrink-0 overflow-hidden border border-border-hairline">
                      {userAvatarUrl ? (
                        <img
                          src={userAvatarUrl}
                          alt={`Avatar ${userName}`}
                          className="w-full h-full object-cover"
                          onError={() => setAvatarLoadError(true)}
                        />
                      ) : (
                        <span>{userInitials}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-on-surface truncate">{userName}</p>
                      <p className="text-[11px] text-charcoal-subtle truncate">{userEmail}</p>
                    </div>
                  </div>
                  <hr aria-hidden="true" className="my-1.5 border-border-hairline" />
                </>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenFavorites?.();
                }}
                className="w-full min-h-11 px-4 text-left text-xs font-semibold text-on-surface hover:bg-surface-container flex items-center justify-between gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
              >
                <span className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                    favorite
                  </span>
                  <span>Favorit Saya</span>
                </span>
                {favoritesCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-fixed text-[10px] font-extrabold">
                    {favoritesCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenNotifications?.();
                }}
                className="w-full min-h-11 px-4 text-left text-xs font-semibold text-on-surface hover:bg-surface-container flex items-center justify-between gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
              >
                <span className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
                    notifications
                  </span>
                  <span>Notifikasi</span>
                </span>
                {notificationsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-error text-white text-[10px] font-extrabold">
                    {notificationsCount}
                  </span>
                )}
              </button>

              <hr aria-hidden="true" className="my-1.5 border-border-hairline" />

              {currentUser ? (
                <>
                  {isAdminUser && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        onNavigate('admin');
                      }}
                      className="w-full min-h-11 px-4 text-left text-xs font-bold text-primary hover:bg-primary/10 flex items-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {isSuperAdminUser ? 'shield_person' : 'admin_panel_settings'}
                      </span>
                      <span>Dashboard {isSuperAdminUser ? 'Super Admin' : 'Admin'}</span>
                    </button>
                  )}

                  {currentUser?.role === 'owner' && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        onNavigate('owner-dashboard');
                      }}
                      className="w-full min-h-11 px-4 text-left text-xs font-bold text-primary hover:bg-primary/10 flex items-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        storefront
                      </span>
                      <span>Dashboard Owner</span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onNavigate('profile', { tab: 'tempat-saya', modal: null });
                    }}
                    className="w-full min-h-11 px-4 text-left text-xs font-semibold text-on-surface hover:bg-surface-container flex items-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                      person
                    </span>
                    <span>Profile</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onNavigate('profile', {
                        tab: 'katalog-reward',
                        modal: null,
                        scrollToRewards: true,
                      });
                    }}
                    className="w-full min-h-11 px-4 text-left text-xs font-semibold text-on-surface hover:bg-surface-container flex items-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[18px] text-amber-500" aria-hidden="true">
                      redeem
                    </span>
                    <span>Rewards</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      if (onOpenPartnershipModal) {
                        onOpenPartnershipModal();
                      } else {
                        onNavigate('partnership-modal');
                      }
                    }}
                    className="w-full min-h-11 px-4 text-left text-xs font-semibold text-on-surface hover:bg-surface-container flex items-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">
                      storefront
                    </span>
                    <span>Ajukan Bisnis</span>
                  </button>

                  <hr aria-hidden="true" className="my-1.5 border-border-hairline" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      if (onLogout) {
                        onLogout();
                      } else {
                        onNavigate('login');
                      }
                    }}
                    className="w-full min-h-11 px-4 text-left text-xs font-bold text-error hover:bg-error/10 flex items-center gap-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      logout
                    </span>
                    <span>Log-out</span>
                  </button>
                </>
              ) : (
                <div className="px-3 pt-1 flex flex-col gap-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onNavigate('login');
                    }}
                    className="w-full min-h-11 px-4 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      login
                    </span>
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onNavigate('register');
                    }}
                    className="w-full min-h-11 px-4 rounded-xl border border-border-hairline hover:bg-surface-container text-on-surface text-xs font-bold flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span>Daftar Akun</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        )}

        {/* Desktop Right Action Icons & Auth */}
        {!subPageHeader && (
        <div className="hidden lg:flex items-center gap-3">
          <div className="flex items-center gap-1">
            {/* Tombol Favorit */}
            <button
              type="button"
              aria-label="Favorit Saya"
              onClick={onOpenFavorites}
              className="relative w-9 h-9 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">favorite</span>
              {favoritesCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary ring-2 ring-surface-card"></span>
              )}
            </button>

            {/* Tombol Notifikasi */}
            <button
              type="button"
              aria-label="Notifikasi"
              onClick={onOpenNotifications}
              className="relative w-9 h-9 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              {notificationsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error ring-2 ring-surface-card"></span>
              )}
            </button>
          </div>

          <div className="h-6 w-0.5 bg-outline-variant/60 rounded-full"></div>

          {/* Profile Dropdown / Auth Buttons */}
          {currentUser ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                aria-expanded={isDropdownOpen}
                aria-haspopup="true"
                className={`flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border transition-all cursor-pointer select-none ${
                  isDropdownOpen || currentPage === 'profile' || currentPage === 'profil'
                    ? 'border-primary bg-primary-container/40 ring-2 ring-primary/20'
                    : 'border-border-hairline hover:bg-surface-container'
                }`}
              >
                <div className="w-7 h-7 rounded-full bg-primary-container text-on-surface font-extrabold text-xs flex items-center justify-center overflow-hidden border border-border-hairline">
                  {userAvatarUrl ? (
                    <img
                      src={userAvatarUrl}
                      alt={`Avatar ${userName}`}
                      className="w-full h-full object-cover"
                      onError={() => setAvatarLoadError(true)}
                    />
                  ) : (
                    <span>{userInitials}</span>
                  )}
                </div>
                <span className="text-xs font-bold text-on-surface hidden sm:inline">{userName}</span>
                <span
                  className={`material-symbols-outlined text-[16px] text-charcoal-subtle transition-transform duration-200 ${
                    isDropdownOpen ? 'rotate-180' : ''
                  }`}
                >
                  keyboard_arrow_down
                </span>
              </button>

              {/* Dropdown Popover */}
              {isDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-surface-card rounded-2xl shadow-xl border border-border-hairline py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  {/* Info Singkat Akun */}
                  <div className="px-4 py-2 border-b border-border-hairline mb-1">
                    <p className="text-xs font-extrabold text-on-surface truncate">{userName}</p>
                    <p className="text-[11px] text-charcoal-subtle truncate">{userEmail}</p>
                    {(currentUser.role || isAdminUser) && (
                      <span
                        className={`inline-block mt-1 text-[9px] font-extrabold px-1.5 py-0.2 rounded uppercase tracking-wider ${
                          isSuperAdminUser
                            ? 'bg-inverse-surface text-primary-container'
                            : 'bg-surface-container text-primary'
                        }`}
                      >
                        {isSuperAdminUser ? 'SUPER ADMIN' : isAdminUser ? 'ADMIN' : currentUser.role}
                      </span>
                    )}
                  </div>

                  {/* 0. Admin Dashboard Link */}
                  {isAdminUser && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsDropdownOpen(false);
                        onNavigate('admin');
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-bold text-primary hover:bg-primary/10 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {isSuperAdminUser ? 'shield_person' : 'admin_panel_settings'}
                      </span>
                      <span>Dashboard {isSuperAdminUser ? 'Super Admin' : 'Admin'}</span>
                    </button>
                  )}

                  {/* 0b. Owner Dashboard Link */}
                  {currentUser?.role === 'owner' && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsDropdownOpen(false);
                        onNavigate('owner-dashboard');
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-bold text-primary hover:bg-primary/10 flex items-center gap-2.5 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">storefront</span>
                      <span>Dashboard Owner</span>
                    </button>
                  )}

                  {/* 1. Profile */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onNavigate('profile', { tab: 'tempat-saya', modal: null });
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-semibold text-on-surface hover:bg-surface-container flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-primary">person</span>
                    <span>Profile</span>
                  </button>

                  {/* 2. Rewards */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onNavigate('profile', {
                        tab: 'katalog-reward',
                        modal: null,
                        scrollToRewards: true,
                      });
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-semibold text-on-surface hover:bg-surface-container flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-amber-500">redeem</span>
                    <span>Rewards</span>
                  </button>

                  {/* 3. Ajukan Bisnis */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      if (onOpenPartnershipModal) {
                        onOpenPartnershipModal();
                      } else {
                        onNavigate('partnership-modal');
                      }
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-semibold text-on-surface hover:bg-surface-container flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-emerald-600">storefront</span>
                    <span>Ajukan Bisnis</span>
                  </button>

                  {/* Garis Pemisah (Divider) */}
                  <div className="my-1.5 border-t border-border-hairline"></div>

                  {/* 4. Log-out */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsDropdownOpen(false);
                      if (onLogout) {
                        onLogout();
                      } else {
                        onNavigate('login');
                      }
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-bold text-error hover:bg-error/10 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    <span>Log-out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 bg-inverse-surface hover:bg-black text-inverse-on-surface shadow-xs transition-all cursor-pointer active:scale-95 flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">login</span>
              <span>Sign In</span>
            </button>
          )}
        </div>
        )}
      </div>
      </header>

      {/* Mobile Bottom Navigation */}
      {!isDetailPage && !simplifiedHeader && (
        <nav
          aria-label="Navigasi utama mobile"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface-card/95 backdrop-blur-md border-t border-border-hairline shadow-[0_-2px_12px_rgba(26,28,27,0.06)] pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-4 h-16 max-w-lg mx-auto px-1">
            {mobileNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={item.active ? 'page' : undefined}
                aria-label={item.ariaLabel}
                onClick={() => onNavigate(item.id)}
                className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
              >
                <span
                  className={`px-3 py-0.5 flex items-center justify-center transition-colors ${
                    item.active ? 'text-primary' : 'text-charcoal-subtle'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[22px] ${item.active ? 'fill-1' : ''}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                </span>
                <span
                  className={
                    item.active
                      ? 'font-extrabold text-primary'
                      : 'font-semibold text-charcoal-subtle'
                  }
                >
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
