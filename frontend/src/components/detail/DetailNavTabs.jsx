import React from 'react';

export default function DetailNavTabs({
  activeTab,
  setActiveTab,
  reviewCount = 0,
}) {
  return (
    <nav
      aria-label="Navigasi bagian detail tempat"
      className="sticky top-16 lg:top-20 z-30 -mx-4 px-4 md:-mx-8 md:px-8 lg:-mx-12 lg:px-12 bg-surface/95 py-2 sm:py-3 border-b border-border-hairline"
    >
      <div
        role="tablist"
        aria-label="Tab Informasi Tempat"
        className="max-w-[1280px] mx-auto flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'fasilitas'}
          onClick={() => setActiveTab('fasilitas')}
          className={`min-h-[36px] sm:min-h-[44px] px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            activeTab === 'fasilitas'
              ? 'bg-inverse-surface text-inverse-on-surface shadow-xs font-bold'
              : 'bg-surface-card hover:bg-surface-container text-on-surface border border-border-hairline'
          }`}
        >
          <span className="material-symbols-outlined text-[15px] sm:text-[18px]" aria-hidden="true">info</span>
          <span>Tentang</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'menu'}
          onClick={() => setActiveTab('menu')}
          className={`min-h-[36px] sm:min-h-[44px] px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            activeTab === 'menu'
              ? 'bg-inverse-surface text-inverse-on-surface shadow-xs font-bold'
              : 'bg-surface-card hover:bg-surface-container text-on-surface border border-border-hairline'
          }`}
        >
          <span className="material-symbols-outlined text-[15px] sm:text-[18px]" aria-hidden="true">restaurant_menu</span>
          <span>Daftar Menu</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ulasan'}
          onClick={() => setActiveTab('ulasan')}
          className={`min-h-[36px] sm:min-h-[44px] px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            activeTab === 'ulasan'
              ? 'bg-inverse-surface text-inverse-on-surface shadow-xs font-bold'
              : 'bg-surface-card hover:bg-surface-container text-on-surface border border-border-hairline'
          }`}
        >
          <span className="material-symbols-outlined text-[15px] sm:text-[18px]" aria-hidden="true">rate_review</span>
          <span>Ulasan</span>
          <span
            className={`text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-full font-bold ${
              activeTab === 'ulasan'
                ? 'bg-white/20 text-white'
                : 'bg-surface-container text-on-surface'
            }`}
          >
            {reviewCount}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'lokasi'}
          onClick={() => setActiveTab('lokasi')}
          className={`min-h-[36px] sm:min-h-[44px] px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            activeTab === 'lokasi'
              ? 'bg-inverse-surface text-inverse-on-surface shadow-xs font-bold'
              : 'bg-surface-card hover:bg-surface-container text-on-surface border border-border-hairline'
          }`}
        >
          <span className="material-symbols-outlined text-[15px] sm:text-[18px]" aria-hidden="true">location_on</span>
          <span>Lokasi & Rute</span>
        </button>
      </div>
    </nav>
  );
}
