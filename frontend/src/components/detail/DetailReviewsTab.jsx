import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RatingDots } from './DetailHeader';
import {
  REVIEW_ASPECTS,
  REVIEW_VERDICT_LABELS,
  getRatingVerdict,
} from './detailData';

function formatReviewDate(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export default function DetailReviewsTab({
  currentUser = null,
  reviews = [],
  reviewsLoading = false,
  reviewsError = null,
  onRetryReviews,
  myReview = null,
  reviewSubmitting = false,
  onOpenWriteReview,
  handleDeleteMyReview,
  openLightboxWithImage,
}) {
  const [scoreFilter, setScoreFilter] = useState('all');
  const [withPhotosOnly, setWithPhotosOnly] = useState(false);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openMenuId, setOpenMenuId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [failedPhotoUrls, setFailedPhotoUrls] = useState(() => new Set());
  const menuContainerRef = useRef(null);
  const sortContainerRef = useRef(null);

  useEffect(() => {
    if (!openMenuId && !sortMenuOpen) return;
    const handleClickOutside = (event) => {
      if (
        openMenuId &&
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target)
      ) {
        setOpenMenuId(null);
      }
      if (
        sortMenuOpen &&
        sortContainerRef.current &&
        !sortContainerRef.current.contains(event.target)
      ) {
        setSortMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenMenuId(null);
        setSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId, sortMenuOpen]);

  const totalReviews = reviews.length;
  const numericAvg =
    totalReviews > 0
      ? reviews.reduce(
          (acc, r) => acc + (Number(r.score ?? r.rating) || 0),
          0,
        ) / totalReviews
      : 0;
  const avgDisplay = numericAvg > 0 ? numericAvg.toFixed(1) : '0.0';
  const verdictLabel =
    totalReviews > 0 ? getRatingVerdict(numericAvg) : 'Belum ada ulasan';

  const aspectAverages = useMemo(
    () =>
      REVIEW_ASPECTS.map((aspect) => {
        const values = reviews
          .map((r) => Number(r?.[aspect.key]))
          .filter((val) => Number.isFinite(val) && val >= 1 && val <= 5);
        const avg =
          values.length > 0
            ? values.reduce((sum, val) => sum + val, 0) / values.length
            : 0;
        return {
          ...aspect,
          count: values.length,
          avg,
        };
      }),
    [reviews],
  );

  const visibleReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = reviews.filter((rev) => {
      const revScore = Math.round(Number(rev.score ?? rev.rating) || 0);
      if (scoreFilter !== 'all' && revScore !== Number(scoreFilter)) {
        return false;
      }
      if (
        withPhotosOnly &&
        (!Array.isArray(rev.photoUrls) || rev.photoUrls.length === 0)
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          rev.reviewText || rev.text || '',
          rev.author || '',
          rev.campus || rev.role || '',
          rev.visitWith || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      const scoreA = Number(a.score ?? a.rating) || 0;
      const scoreB = Number(b.score ?? b.rating) || 0;
      const timeA = new Date(a.createdAt || 0).getTime() || 0;
      const timeB = new Date(b.createdAt || 0).getTime() || 0;

      if (sortBy === 'highest') {
        return scoreB - scoreA || timeB - timeA;
      }
      if (sortBy === 'lowest') {
        return scoreA - scoreB || timeB - timeA;
      }
      return timeB - timeA;
    });
    return sorted;
  }, [reviews, scoreFilter, withPhotosOnly, searchQuery, sortBy]);

  const activeFilterCount =
    (scoreFilter !== 'all' ? 1 : 0) + (withPhotosOnly ? 1 : 0);

  const resetFilters = () => {
    setScoreFilter('all');
    setWithPhotosOnly(false);
    setSearchQuery('');
  };

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-extrabold text-on-surface tracking-tight">
          Ulasan
        </h2>

        <div className="flex items-center gap-3 sm:gap-4">
          <span className="text-xs sm:text-sm font-semibold text-on-surface underline underline-offset-4">
            Semua ulasan ({totalReviews})
          </span>
          <button
            type="button"
            onClick={() => onOpenWriteReview?.(myReview || null)}
            className="min-h-11 px-4 sm:px-5 rounded-full bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-xs cursor-pointer active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span
              className="material-symbols-outlined text-[17px]"
              aria-hidden="true"
            >
              edit
            </span>
            <span>{myReview ? 'Edit Ulasan' : 'Tulis Ulasan'}</span>
          </button>
        </div>
      </div>

      <section
        aria-label="Ringkasan rating tempat"
        className="bg-surface-card rounded-2xl border border-border-hairline p-4 sm:p-6 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-5 lg:gap-6 items-center"
      >
        <div className="md:col-span-3 bg-surface-container-low rounded-xl p-4 sm:p-5 border border-border-hairline/70 flex flex-col items-center justify-center text-center gap-1.5">
          <span className="text-4xl sm:text-[42px] font-extrabold text-on-surface leading-none tabular-nums">
            {avgDisplay}
          </span>
          <span className="text-sm font-bold text-on-surface mt-0.5">
            {verdictLabel}
          </span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <RatingDots rating={numericAvg} size="md" />
            <span className="text-xs font-semibold text-charcoal-subtle tabular-nums">
              ({totalReviews})
            </span>
          </div>
        </div>

        <div className="md:col-span-5 flex flex-col gap-1.5 min-w-0">
          {[5, 4, 3, 2, 1].map((scoreVal) => {
            const count = reviews.filter(
              (r) => Math.round(Number(r.score ?? r.rating)) === scoreVal,
            ).length;
            const pct = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
            const label = REVIEW_VERDICT_LABELS[scoreVal - 1];
            const isSelected = scoreFilter === String(scoreVal);

            return (
              <button
                key={scoreVal}
                type="button"
                onClick={() =>
                  setScoreFilter((prev) =>
                    prev === String(scoreVal) ? 'all' : String(scoreVal),
                  )
                }
                aria-pressed={isSelected}
                aria-label={`Filter ulasan ${label} (${scoreVal} dari 5), ${count} ulasan`}
                className={`w-full min-h-[30px] px-2 py-0.5 rounded-lg flex items-center gap-3 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isSelected
                    ? 'bg-primary-container/35'
                    : 'hover:bg-surface-container-low'
                }`}
              >
                <span className="w-20 sm:w-22 shrink-0 text-xs font-semibold text-on-surface truncate">
                  {label}
                </span>
                <div className="flex-1 h-2.5 bg-surface-container rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-7 shrink-0 text-right text-xs font-bold text-charcoal-subtle tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="md:col-span-4 md:border-l md:border-border-hairline md:pl-5 lg:pl-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2.5 pt-2 md:pt-0 border-t md:border-t-0 border-border-hairline min-w-0">
          {aspectAverages.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3"
            >
              <span className="text-xs font-semibold text-on-surface truncate">
                {item.label}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <RatingDots rating={item.avg} size="sm" />
                <span className="w-7 text-right text-xs font-bold text-charcoal-subtle tabular-nums">
                  {item.count > 0 ? item.avg.toFixed(1) : '-'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setFilterPanelOpen((prev) => !prev)}
            aria-expanded={filterPanelOpen}
            className={`min-h-11 px-4 rounded-full border text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              filterPanelOpen || activeFilterCount > 0
                ? 'bg-inverse-surface text-inverse-on-surface border-inverse-surface'
                : 'bg-surface-card hover:bg-surface-container border-outline-variant text-on-surface'
            }`}
          >
            <span
              className="material-symbols-outlined text-[17px]"
              aria-hidden="true"
            >
              tune
            </span>
            <span>
              {activeFilterCount > 0
                ? `Filter (${activeFilterCount})`
                : 'Filter'}
            </span>
          </button>

          <div className="relative" ref={sortContainerRef}>
            <button
              type="button"
              onClick={() => setSortMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={sortMenuOpen}
              aria-label="Urutkan ulasan"
              className="min-h-11 px-4 rounded-full border border-outline-variant bg-surface-card hover:bg-surface-container text-xs sm:text-sm font-bold text-on-surface inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span>
                Urutkan:{' '}
                {sortBy === 'highest'
                  ? 'Rating Tertinggi'
                  : sortBy === 'lowest'
                  ? 'Rating Terendah'
                  : 'Terbaru'}
              </span>
              <span
                className={`material-symbols-outlined text-[18px] text-charcoal-subtle transition-transform ${
                  sortMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              >
                expand_more
              </span>
            </button>

            {sortMenuOpen && (
              <div
                role="listbox"
                aria-label="Pilihan urutkan ulasan"
                className="absolute left-0 mt-1.5 w-52 bg-surface-card rounded-2xl shadow-lg border border-border-hairline py-1.5 z-20"
              >
                {[
                  { value: 'newest', label: 'Terbaru' },
                  { value: 'highest', label: 'Rating Tertinggi' },
                  { value: 'lowest', label: 'Rating Terendah' },
                ].map((opt) => {
                  const selected = sortBy === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setSortBy(opt.value);
                        setSortMenuOpen(false);
                      }}
                      className={`w-full min-h-10 px-4 text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-primary-container/35 text-on-surface'
                          : 'text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {selected && (
                        <span
                          className="material-symbols-outlined text-[16px] text-primary"
                          aria-hidden="true"
                        >
                          check
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="relative w-full sm:w-auto sm:flex-1 sm:max-w-sm min-w-0">
            <span
              className="material-symbols-outlined text-[18px] text-charcoal-subtle pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari ulasan"
              placeholder="Cari ulasan..."
              className="w-full min-h-11 pl-10 pr-9 rounded-full border border-outline-variant bg-surface-card text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-on-surface transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian ulasan"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-charcoal-subtle hover:bg-surface-container hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>
        </div>

        {filterPanelOpen && (
          <div className="bg-surface-card rounded-2xl border border-border-hairline p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'all', label: 'Semua Rating' },
                { key: '5', label: '5' },
                { key: '4', label: '4' },
                { key: '3', label: '3' },
                { key: '2', label: '2' },
                { key: '1', label: '1' },
              ].map((chip) => {
                const active = scoreFilter === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setScoreFilter(chip.key)}
                    className={`min-h-10 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      active
                        ? 'bg-inverse-surface text-inverse-on-surface'
                        : 'bg-surface-container-low hover:bg-surface-container border border-border-hairline text-on-surface'
                    }`}
                  >
                    {chip.key !== 'all' && (
                      <span
                        className={`w-2.5 h-2.5 rounded-full inline-block ${
                          active ? 'bg-primary-container' : 'bg-primary'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{chip.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                aria-pressed={withPhotosOnly}
                onClick={() => setWithPhotosOnly((prev) => !prev)}
                className={`min-h-10 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  withPhotosOnly
                    ? 'bg-primary-container text-on-primary-fixed border border-primary/40'
                    : 'bg-surface-container-low hover:bg-surface-container border border-border-hairline text-on-surface'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[15px]"
                  aria-hidden="true"
                >
                  photo_camera
                </span>
                <span>Dengan foto</span>
              </button>
            </div>

            {(activeFilterCount > 0 || searchQuery.trim()) && (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-10 px-3 rounded-full text-xs font-bold text-primary hover:bg-primary-container/25 transition-colors cursor-pointer"
              >
                Reset filter
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4">
        {reviewsLoading ? (
          <div className="space-y-4" aria-label="Memuat daftar ulasan">
            {[1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="bg-surface-card rounded-2xl p-6 border border-border-hairline animate-pulse space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-surface-container-high" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-36 bg-surface-container-high rounded" />
                    <div className="h-3 w-52 bg-surface-container rounded" />
                  </div>
                </div>
                <div className="h-14 bg-surface-container rounded-xl" />
              </div>
            ))}
          </div>
        ) : reviewsError ? (
          <div className="bg-surface-card rounded-2xl p-8 text-center border border-border-hairline flex flex-col items-center gap-3">
            <span
              className="material-symbols-outlined text-[32px] text-error"
              aria-hidden="true"
            >
              error_outline
            </span>
            <p className="text-sm font-bold text-on-surface">
              Gagal Memuat Ulasan
            </p>
            <p className="text-xs text-charcoal-subtle max-w-sm">
              {reviewsError}
            </p>
            {onRetryReviews && (
              <button
                type="button"
                onClick={onRetryReviews}
                className="min-h-11 px-5 rounded-full bg-inverse-surface text-inverse-on-surface text-xs font-bold hover:bg-black transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Muat Ulang Ulasan
              </button>
            )}
          </div>
        ) : visibleReviews.length === 0 ? (
          <div className="bg-surface-card rounded-2xl p-10 text-center border border-dashed border-border-hairline flex flex-col items-center justify-center gap-2">
            <span
              className="material-symbols-outlined text-[36px] text-charcoal-subtle"
              aria-hidden="true"
            >
              rate_review
            </span>
            <p className="text-sm font-bold text-on-surface">
              {totalReviews === 0
                ? 'Belum Ada Ulasan'
                : 'Tidak Ada Ulasan yang Cocok'}
            </p>
            <p className="text-xs text-charcoal-subtle max-w-sm">
              {totalReviews === 0
                ? 'Jadilah yang pertama menuliskan pengalaman nugas atau nongkrong di tempat ini.'
                : 'Coba ubah kata kunci pencarian atau reset filter rating yang aktif.'}
            </p>
            {totalReviews === 0 ? (
              <button
                type="button"
                onClick={() => onOpenWriteReview?.(null)}
                className="mt-2 min-h-11 px-5 rounded-full bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  edit
                </span>
                <span>Tulis Ulasan Pertama</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 min-h-11 px-5 rounded-full border border-outline-variant hover:bg-surface-container text-on-surface text-xs font-bold transition-colors cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          visibleReviews.map((rev) => {
            const revScore = Number(rev.score ?? rev.rating) || 5;
            const dateLabel = formatReviewDate(rev.createdAt);
            const isOwnReview = Boolean(
              currentUser?.id && rev.userId && rev.userId === currentUser.id,
            );
            const revPhotos = Array.isArray(rev.photoUrls)
              ? rev.photoUrls.filter(Boolean)
              : [];
            const revAspects = REVIEW_ASPECTS.map((aspect) => ({
              ...aspect,
              score: Number(rev?.[aspect.key]),
            })).filter(
              (item) =>
                Number.isFinite(item.score) && item.score >= 1 && item.score <= 5,
            );

            return (
              <article
                key={rev.id}
                className="bg-surface-card rounded-2xl p-5 sm:p-6 shadow-xs border border-border-hairline flex flex-col gap-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {rev.avatarUrl ? (
                      <img
                        src={rev.avatarUrl}
                        alt={rev.author}
                        width={42}
                        height={42}
                        loading="lazy"
                        decoding="async"
                        className="w-10 h-10 rounded-full object-cover border border-border-hairline shrink-0"
                      />
                    ) : (
                      <div
                        className="w-10 h-10 rounded-full bg-primary-container text-on-primary-fixed font-bold flex items-center justify-center text-sm shrink-0"
                        aria-hidden="true"
                      >
                        {rev.initials || 'M'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
                        <h3 className="font-bold text-on-surface truncate max-w-[200px] sm:max-w-none">
                          {rev.author}
                        </h3>
                        {isOwnReview && (
                          <span className="text-[11px] font-bold text-primary">
                            (Kamu)
                          </span>
                        )}
                        {dateLabel && (
                          <span className="text-xs text-charcoal-subtle">
                            menulis ulasan · {dateLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-charcoal-subtle truncate">
                        {rev.campus || rev.role || 'Mahasiswa Pengguna pNongki'}
                        {rev.visitWith ? ` · ${rev.visitWith}` : ''}
                      </p>
                    </div>
                  </div>

                  {isOwnReview && (
                    <div
                      className="relative shrink-0"
                      ref={openMenuId === rev.id ? menuContainerRef : undefined}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId((prev) =>
                            prev === rev.id ? null : rev.id,
                          )
                        }
                        aria-label="Opsi ulasan saya"
                        aria-expanded={openMenuId === rev.id}
                        aria-haspopup="menu"
                        className="min-w-11 min-h-11 rounded-full hover:bg-surface-container text-charcoal-subtle hover:text-on-surface flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <span
                          className="material-symbols-outlined text-[20px]"
                          aria-hidden="true"
                        >
                          more_horiz
                        </span>
                      </button>

                      {openMenuId === rev.id && (
                        <div
                          role="menu"
                          className="absolute right-0 mt-1 w-44 bg-surface-card rounded-xl shadow-lg border border-border-hairline py-1.5 z-20"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              onOpenWriteReview?.(rev);
                            }}
                            className="w-full min-h-10 px-3.5 text-left text-xs font-bold text-on-surface hover:bg-surface-container flex items-center gap-2 cursor-pointer"
                          >
                            <span
                              className="material-symbols-outlined text-[17px]"
                              aria-hidden="true"
                            >
                              edit
                            </span>
                            <span>Edit Ulasan</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              setConfirmDeleteId(rev.id);
                            }}
                            className="w-full min-h-10 px-3.5 text-left text-xs font-bold text-error hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                          >
                            <span
                              className="material-symbols-outlined text-[17px]"
                              aria-hidden="true"
                            >
                              delete
                            </span>
                            <span>Hapus Ulasan</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {confirmDeleteId === rev.id && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-error">
                      Hapus ulasan Anda dari tempat ini?
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-9 px-3.5 rounded-lg bg-white text-on-surface text-xs font-semibold border border-border-hairline cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={reviewSubmitting}
                        onClick={async () => {
                          await handleDeleteMyReview?.();
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-9 px-3.5 rounded-lg bg-error text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                      >
                        Ya, Hapus
                      </button>
                    </div>
                  </div>
                )}

                {revPhotos.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    {revPhotos.map((photoUrl, photoIdx) => {
                      const hasFailed = failedPhotoUrls.has(photoUrl);
                      return (
                        <button
                          key={`${rev.id}-photo-${photoIdx}`}
                          type="button"
                          onClick={() => openLightboxWithImage?.(photoUrl)}
                          aria-label={`Lihat foto ulasan ${photoIdx + 1} dari ${rev.author}`}
                          className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-border-hairline bg-surface-container hover:opacity-90 transition-opacity cursor-pointer shrink-0 flex flex-col items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          {hasFailed ? (
                            <span className="flex flex-col items-center justify-center gap-1 text-charcoal-subtle px-2 text-center">
                              <span
                                className="material-symbols-outlined text-[22px]"
                                aria-hidden="true"
                              >
                                photo
                              </span>
                              <span className="text-[10px] font-semibold leading-tight">
                                Foto #{photoIdx + 1}
                              </span>
                            </span>
                          ) : (
                            <img
                              src={photoUrl}
                              alt={`Foto ulasan ${rev.author} #${photoIdx + 1}`}
                              width={96}
                              height={96}
                              loading="lazy"
                              decoding="async"
                              onError={() =>
                                setFailedPhotoUrls((prev) => {
                                  const next = new Set(prev);
                                  next.add(photoUrl);
                                  return next;
                                })
                              }
                              className="w-full h-full object-cover"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div
                  className="flex items-center gap-2"
                  aria-label={`Rating ${revScore} dari 5`}
                >
                  <RatingDots rating={revScore} size="md" />
                </div>

                <p className="text-sm text-on-surface leading-relaxed whitespace-pre-line">
                  {rev.reviewText || rev.text}
                </p>

                {revAspects.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-border-hairline/70">
                    {revAspects.map((aspect) => (
                      <div key={aspect.key} className="flex flex-col gap-1">
                        <span className="text-[11px] font-bold text-on-surface">
                          {aspect.label}
                        </span>
                        <RatingDots rating={aspect.score} size="xs" />
                      </div>
                    ))}
                  </div>
                )}

                {rev.ownerReply && (
                  <div className="bg-surface-container-low rounded-xl p-3.5 border border-border-hairline flex flex-col gap-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                        <span
                          className="material-symbols-outlined text-[15px]"
                          aria-hidden="true"
                        >
                          storefront
                        </span>
                        <span>Balasan Pengelola Tempat</span>
                      </div>
                      {rev.ownerRepliedAt && (
                        <span className="text-[11px] text-charcoal-subtle">
                          {formatReviewDate(rev.ownerRepliedAt)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-on-surface leading-relaxed whitespace-pre-line">
                      {rev.ownerReply}
                    </p>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
