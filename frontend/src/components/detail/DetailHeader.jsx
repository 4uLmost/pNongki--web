import React from 'react';

const CATEGORY_DISPLAY_MAP = {
  nongkrong: 'Nongkrong & Chill',
  nugas: 'Nugas & Co-working',
  olahraga: 'Olahraga & Aktivitas',
  'fasilitas-umum': 'Fasilitas Publik',
  fasilitas_publik: 'Fasilitas Publik',
};

export function RatingDots({ rating, size = 'md' }) {
  const numeric = Number(rating) || 0;
  const dotClass =
    size === 'xs'
      ? 'w-2.5 h-2.5'
      : size === 'sm'
      ? 'w-3 h-3'
      : size === 'lg'
      ? 'w-4 h-4'
      : 'w-3.5 h-3.5';
  const gapClass = size === 'xs' ? 'gap-0.5' : 'gap-1';
  return (
    <span className={`inline-flex items-center ${gapClass}`} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((idx) => {
        if (numeric >= idx - 0.15) {
          return (
            <span
              key={idx}
              className={`${dotClass} rounded-full bg-primary inline-block shrink-0`}
            />
          );
        }
        if (numeric >= idx - 0.65) {
          return (
            <span
              key={idx}
              className={`relative ${dotClass} rounded-full border border-primary bg-surface-card overflow-hidden inline-block shrink-0`}
            >
              <span className="absolute inset-y-0 left-0 w-1/2 bg-primary" />
            </span>
          );
        }
        return (
          <span
            key={idx}
            className={`${dotClass} rounded-full border border-primary/45 bg-transparent inline-block shrink-0`}
          />
        );
      })}
    </span>
  );
}

export default function DetailHeader({
  currentPlace,
  isPartner,
  isFavorite,
  currentCity,
  rating,
  reviewCount,
  setActiveTab,
  onWriteReview,
  onToggleFavorite,
  showToast,
}) {
  const displayReviewsCount =
    reviewCount !== undefined && reviewCount !== null
      ? Number(reviewCount)
      : Number(currentPlace.reviewCount || 0);
  const rawRating =
    rating !== undefined && rating !== null
      ? Number(rating)
      : Number(currentPlace.rating || 0);
  const numericRating = displayReviewsCount > 0 ? rawRating : 0;
  const displayRating = numericRating > 0 ? numericRating.toFixed(1) : '0.0';
  const cityLabel = (
    currentPlace.city ||
    currentCity ||
    'Bandung'
  ).replace(/\s*\(.*?\)/, '');
  const categoryKeys =
    Array.isArray(currentPlace.categoryKeys) && currentPlace.categoryKeys.length > 0
      ? currentPlace.categoryKeys
      : [currentPlace.categoryKey];
  const categoryLabel =
    categoryKeys
      .map((key) => CATEGORY_DISPLAY_MAP[key])
      .filter(Boolean)
      .join(', ') ||
    currentPlace.category ||
    'Spot Nongkrong';
  const priceLabel = currentPlace.priceRange || currentPlace.price_range;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start justify-between gap-3 min-w-0 flex-1">
          <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-extrabold text-on-surface tracking-tight leading-[1.12]">
            {currentPlace.name}
            {isPartner && (
              <span className="hidden sm:inline-flex items-center gap-1 ml-2.5 align-middle text-xs font-semibold text-charcoal-subtle tracking-normal">
                <span
                  className="material-symbols-outlined text-[16px] text-primary"
                  aria-hidden="true"
                >
                  verified
                </span>
                <span>Mitra Resmi</span>
              </span>
            )}
          </h1>

          {isPartner && (
            <span
              className="sm:hidden shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full text-primary mt-1"
              title="Mitra Resmi pNongki"
              aria-label="Mitra Resmi pNongki"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                verified
              </span>
            </span>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            aria-label={isFavorite ? 'Hapus dari favorit' : 'Simpan tempat favorit'}
            aria-pressed={isFavorite}
            onClick={(e) => {
              onToggleFavorite?.(currentPlace.id, e);
              showToast?.(
                isFavorite ? 'Dihapus dari favorit.' : 'Tersimpan di tempat favorit.',
              );
            }}
            className={`min-h-11 px-3.5 rounded-full transition-colors inline-flex items-center gap-1.5 text-sm font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              isFavorite
                ? 'bg-red-50 text-error border border-red-200'
                : 'hover:bg-surface-container text-on-surface'
            }`}
          >
            <span
              className={`material-symbols-outlined text-[19px] ${
                isFavorite ? 'text-error fill-1' : 'text-on-surface'
              }`}
              aria-hidden="true"
            >
              favorite
            </span>
            <span className="underline underline-offset-4">
              {isFavorite ? 'Tersimpan' : 'Simpan'}
            </span>
          </button>

          <button
            type="button"
            onClick={onWriteReview}
            className="min-h-11 px-4 rounded-full border border-on-surface/35 bg-surface-card hover:bg-surface-container text-on-surface text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              edit
            </span>
            <span>Review</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 text-sm text-charcoal-subtle">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('ulasan')}
            aria-label={`Rating ${displayRating} dari 5 berdasarkan ${displayReviewsCount} ulasan`}
            className="inline-flex items-center gap-2 text-on-surface hover:text-primary transition-colors cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="font-bold text-sm">{displayRating}</span>
            <RatingDots rating={numericRating} />
            <span className="font-medium text-charcoal-subtle underline underline-offset-4 group-hover:text-on-surface">
              ({displayReviewsCount} ulasan)
            </span>
          </button>

          <span className="hidden sm:inline text-outline-variant" aria-hidden="true">
            ·
          </span>

          <div className="hidden sm:flex items-center gap-2 flex-wrap text-on-surface">
            <span className="font-medium">{cityLabel}</span>
            <span className="text-outline-variant" aria-hidden="true">
              ·
            </span>
            <span className="font-medium">{categoryLabel}</span>
            {priceLabel && (
              <>
                <span className="text-outline-variant" aria-hidden="true">
                  ·
                </span>
                <span className="font-medium">{priceLabel}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex sm:hidden flex-wrap items-center gap-x-2 gap-y-1 text-xs text-on-surface-variant font-medium">
          <span>{cityLabel}</span>
          <span className="text-outline-variant" aria-hidden="true">
            ·
          </span>
          <span>{categoryLabel}</span>
          {priceLabel && (
            <>
              <span className="text-outline-variant" aria-hidden="true">
                ·
              </span>
              <span>{priceLabel}</span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
