import React from 'react';

export default function DetailBreadcrumb({
  currentPlace,
  isFavorite = false,
  onNavigate,
  onBack,
  onToggleFavorite,
  onWriteReview,
  showToast,
}) {
  const cityLabel = currentPlace?.city || 'Bandung';

  return (
    <section className="flex flex-col gap-2">
      <div className="flex sm:hidden items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (onBack ? onBack() : onNavigate?.('explore'))}
          className="min-h-11 -ml-1.5 px-1.5 inline-flex items-center gap-1 text-xs font-semibold text-on-surface hover:text-primary transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            chevron_left
          </span>
          <span className="truncate max-w-[200px]">Lihat semua di {cityLabel}</span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label={isFavorite ? 'Hapus dari favorit' : 'Simpan tempat ke favorit'}
            aria-pressed={isFavorite}
            onClick={(e) => {
              onToggleFavorite?.(currentPlace.id, e);
              showToast?.(isFavorite ? 'Dihapus dari favorit.' : 'Tersimpan di tempat favorit.');
            }}
            className="min-w-11 min-h-11 rounded-full flex items-center justify-center hover:bg-surface-container transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span
              className={`material-symbols-outlined text-[21px] ${
                isFavorite ? 'text-error fill-1' : 'text-on-surface'
              }`}
              aria-hidden="true"
            >
              favorite
            </span>
          </button>

          <button
            type="button"
            aria-label="Tulis review"
            onClick={onWriteReview}
            className="min-w-11 min-h-11 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              edit
            </span>
          </button>
        </div>
      </div>

      <nav
        aria-label="Breadcrumb"
        className="hidden sm:flex items-center gap-1.5 flex-wrap text-xs text-charcoal-subtle font-medium"
      >
        <button
          type="button"
          onClick={() => onNavigate?.('beranda')}
          className="hover:text-on-surface hover:underline transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Beranda
        </button>
        <span className="material-symbols-outlined text-[14px] text-outline-variant" aria-hidden="true">
          chevron_right
        </span>
        <button
          type="button"
          onClick={() => onNavigate?.('explore')}
          className="hover:text-on-surface hover:underline transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Explore
        </button>
        <span className="material-symbols-outlined text-[14px] text-outline-variant" aria-hidden="true">
          chevron_right
        </span>
        <button
          type="button"
          onClick={() =>
            onNavigate?.('explore', { category: currentPlace.categoryKey || 'nongkrong' })
          }
          className="hover:text-on-surface hover:underline transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {currentPlace.category || 'Nugas & Co-working'}
        </button>
        <span className="material-symbols-outlined text-[14px] text-outline-variant" aria-hidden="true">
          chevron_right
        </span>
        <span className="text-on-surface font-semibold truncate max-w-[260px] md:max-w-none">
          {currentPlace.name}
        </span>
      </nav>
    </section>
  );
}
