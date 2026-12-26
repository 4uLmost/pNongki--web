import React from 'react';

export default function ExploreSearchBar({
  searchQuery = '',
  onClearSearch,
  onOpenSearch,
  onOpenAi,
  onOpenMobileFilter,
  onOpenMobileMap,
  activeFilterCount = 0,
  totalItems = 0,
  isVisible = true,
}) {
  const hasQuery = Boolean(searchQuery && searchQuery.trim());

  return (
    <div
      aria-hidden={!isVisible}
      className={`sticky top-16 lg:top-20 z-30 w-full border-b border-border-hairline bg-surface-card/95 backdrop-blur-md shadow-xs transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none ${
        isVisible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : '-translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-14 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex-1 min-w-0 flex items-center bg-surface rounded-2xl border border-border-hairline hover:border-outline-variant focus-within:border-primary focus-within:ring-1 focus-within:ring-primary transition-colors shadow-xs">
            <button
              type="button"
              onClick={onOpenSearch}
              tabIndex={isVisible ? 0 : -1}
              aria-label={hasQuery ? `Ubah pencarian: ${searchQuery}` : 'Cari tempat nongkrong atau nugas'}
              className="flex-1 min-w-0 min-h-11 px-3.5 py-2 flex items-center gap-2.5 text-left rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
            >
              <span
                className="material-symbols-outlined text-[20px] text-primary shrink-0"
                aria-hidden="true"
              >
                search
              </span>
              <span
                className={`text-xs sm:text-sm truncate ${
                  hasQuery ? 'font-bold text-on-surface' : 'font-medium text-charcoal-subtle'
                }`}
              >
                {hasQuery
                  ? searchQuery
                  : 'Cari kafe nugas, spot nongkrong, atau fasilitas publik...'}
              </span>
            </button>

            {hasQuery && (
              <button
                type="button"
                onClick={onClearSearch}
                tabIndex={isVisible ? 0 : -1}
                aria-label="Hapus kata kunci pencarian"
                className="min-w-10 min-h-10 mr-1 rounded-xl flex items-center justify-center text-charcoal-subtle hover:text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenAi}
            tabIndex={isVisible ? 0 : -1}
            aria-label="Tanya AI"
            title="Tanya AI"
            className="shrink-0 min-w-11 min-h-11 px-3 sm:px-4 rounded-2xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-xs active:scale-95 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span
              className="material-symbols-outlined text-[19px] text-primary-container"
              aria-hidden="true"
            >
              assistant
            </span>
            <span className="hidden sm:inline">Tanya AI</span>
          </button>
        </div>

        <div className="flex lg:hidden items-center justify-between gap-2.5 pt-2.5">
          <button
            type="button"
            onClick={onOpenMobileFilter}
            tabIndex={isVisible ? 0 : -1}
            className="min-h-11 px-4 rounded-full border border-on-surface/25 bg-surface-card hover:bg-surface-container text-on-surface text-xs font-extrabold inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              tune
            </span>
            <span>
              Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenMobileMap}
            tabIndex={isVisible ? 0 : -1}
            className="min-h-11 px-4 rounded-full bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-extrabold inline-flex items-center gap-2 shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span
              className="material-symbols-outlined text-[17px] text-primary-container"
              aria-hidden="true"
            >
              map
            </span>
            <span>Peta</span>
            <span className="px-1.5 py-0.5 rounded-full bg-primary-container text-on-primary-fixed text-[10px] font-extrabold leading-none">
              {totalItems}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
