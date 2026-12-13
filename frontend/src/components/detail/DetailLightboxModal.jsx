import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RatingDots } from './DetailHeader';

const FALLBACK_MODAL_IMAGE =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80';

function getSlideBucket(slide) {
  const cat = slide?.category;
  if (!cat || cat === 'venue' || cat === 'indoor' || cat === 'outdoor' || cat === 'facility') {
    return 'venue';
  }
  return cat;
}

function formatPhotoDate(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export default function DetailLightboxModal({
  isOpen,
  initialMode = 'single',
  onClose,
  slides = [],
  currentIndex = 0,
  setCurrentIndex,
  place = null,
  rating = 0,
  reviewCount = 0,
  isFavorite = false,
  onToggleFavorite,
  showToast,
}) {
  const [viewMode, setViewMode] = useState(initialMode);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setViewMode(initialMode === 'album' ? 'album' : 'single');
      setSelectedCategory('all');
      setMobileSheetOpen(false);
    }
  }, [isOpen, initialMode]);

  const categories = useMemo(() => {
    const venueSlides = slides.filter((s) => getSlideBucket(s) === 'venue');
    const menuSlides = slides.filter((s) => getSlideBucket(s) === 'menu');
    const bookSlides = slides.filter((s) => getSlideBucket(s) === 'physical_menu');
    const reviewSlides = slides.filter((s) => getSlideBucket(s) === 'review');

    const list = [
      {
        id: 'all',
        label: 'Semua Foto',
        count: slides.length,
        thumb: slides[0]?.image || FALLBACK_MODAL_IMAGE,
      },
    ];
    if (venueSlides.length > 0) {
      list.push({
        id: 'venue',
        label: 'Area & Suasana',
        count: venueSlides.length,
        thumb: venueSlides[0].image,
      });
    }
    if (menuSlides.length > 0) {
      list.push({
        id: 'menu',
        label: 'Daftar Menu',
        count: menuSlides.length,
        thumb: menuSlides[0].image,
      });
    }
    if (bookSlides.length > 0) {
      list.push({
        id: 'physical_menu',
        label: 'Buku Menu',
        count: bookSlides.length,
        thumb: bookSlides[0].image,
      });
    }
    if (reviewSlides.length > 0) {
      list.push({
        id: 'review',
        label: 'Foto Ulasan',
        count: reviewSlides.length,
        thumb: reviewSlides[0].image,
      });
    }
    return list;
  }, [slides]);

  const activeCategoryObj =
    categories.find((c) => c.id === selectedCategory) || categories[0];

  const filteredSlides = useMemo(() => {
    if (selectedCategory === 'all') return slides;
    return slides.filter((s) => getSlideBucket(s) === selectedCategory);
  }, [slides, selectedCategory]);

  const currentSlide = useMemo(() => {
    const candidate = slides[currentIndex];
    if (
      candidate &&
      (selectedCategory === 'all' || getSlideBucket(candidate) === selectedCategory)
    ) {
      return candidate;
    }
    return filteredSlides[0] || slides[0];
  }, [slides, currentIndex, selectedCategory, filteredSlides]);

  const positionInFiltered = useMemo(() => {
    if (!currentSlide || filteredSlides.length === 0) return 0;
    const idx = filteredSlides.findIndex((s) => s.image === currentSlide.image);
    return idx === -1 ? 0 : idx;
  }, [filteredSlides, currentSlide]);

  const handleSelectCategory = (catId) => {
    setSelectedCategory(catId);
    if (catId === 'all') return;
    const targetIdx = slides.findIndex((s) => getSlideBucket(s) === catId);
    if (targetIdx !== -1) {
      setCurrentIndex(targetIdx);
    }
  };

  const openSingleFromGrid = (slide) => {
    const globalIdx = slides.findIndex((s) => s.image === slide.image);
    if (globalIdx !== -1) {
      setCurrentIndex(globalIdx);
    }
    setMobileSheetOpen(false);
    setViewMode('single');
  };

  const handlePrev = useCallback(() => {
    if (filteredSlides.length <= 1) return;
    const prevIdx =
      positionInFiltered <= 0 ? filteredSlides.length - 1 : positionInFiltered - 1;
    const target = filteredSlides[prevIdx];
    const globalIdx = slides.findIndex((s) => s.image === target?.image);
    if (globalIdx !== -1) setCurrentIndex(globalIdx);
  }, [filteredSlides, positionInFiltered, slides, setCurrentIndex]);

  const handleNext = useCallback(() => {
    if (filteredSlides.length <= 1) return;
    const nextIdx =
      positionInFiltered >= filteredSlides.length - 1 ? 0 : positionInFiltered + 1;
    const target = filteredSlides[nextIdx];
    const globalIdx = slides.findIndex((s) => s.image === target?.image);
    if (globalIdx !== -1) setCurrentIndex(globalIdx);
  }, [filteredSlides, positionInFiltered, slides, setCurrentIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (mobileSheetOpen) {
          setMobileSheetOpen(false);
        } else {
          onClose();
        }
      }
      if (viewMode === 'single') {
        if (e.key === 'ArrowLeft') handlePrev();
        if (e.key === 'ArrowRight') handleNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, mobileSheetOpen, viewMode, onClose, handlePrev, handleNext]);

  const handleImageError = (e) => {
    if (e.currentTarget.src !== FALLBACK_MODAL_IMAGE) {
      e.currentTarget.src = FALLBACK_MODAL_IMAGE;
    }
  };

  if (!isOpen || slides.length === 0) return null;

  const numericRating = Number(reviewCount) > 0 ? Number(rating) || 0 : 0;
  const displayRating = numericRating > 0 ? numericRating.toFixed(1) : '0.0';
  const placeName = place?.name || 'Galeri Tempat';
  const reviewMeta = currentSlide?.reviewMeta || null;
  const counterLabel = `${positionInFiltered + 1} dari ${filteredSlides.length}`;

  const renderDesktopInfoBody = () => {
    if (reviewMeta) {
      const dateStr = formatPhotoDate(reviewMeta.createdAt);
      return (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            {reviewMeta.avatarUrl ? (
              <img
                src={reviewMeta.avatarUrl}
                alt={reviewMeta.author}
                width={40}
                height={40}
                className="w-10 h-10 rounded-full object-cover border border-border-hairline shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-fixed font-bold text-sm flex items-center justify-center shrink-0">
                {reviewMeta.initials || 'M'}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-bold text-on-surface truncate">
                {reviewMeta.author}
              </p>
              <p className="text-xs text-charcoal-subtle truncate">
                {reviewMeta.campus}
              </p>
            </div>
          </div>

          <RatingDots rating={reviewMeta.score} size="sm" />

          {reviewMeta.text && (
            <p className="text-sm text-on-surface leading-relaxed">
              {reviewMeta.text}
            </p>
          )}

          {dateStr && (
            <p className="text-xs font-semibold text-charcoal-subtle pt-1">
              {dateStr}
            </p>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-3">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container text-on-surface text-[11px] font-bold w-fit">
          <span>{currentSlide?.badge || activeCategoryObj?.label || 'Foto Tempat'}</span>
        </div>

        <div>
          <h3 className="text-base font-extrabold text-on-surface leading-snug">
            {currentSlide?.title || placeName}
          </h3>
          {currentSlide?.price && (
            <p className="text-sm font-bold text-primary mt-1">{currentSlide.price}</p>
          )}
        </div>

        {currentSlide?.desc && (
          <p className="text-sm text-charcoal-subtle leading-relaxed">
            {currentSlide.desc}
          </p>
        )}

        <div className="pt-3 border-t border-border-hairline text-xs text-charcoal-subtle flex flex-col gap-1">
          <span className="font-bold text-on-surface">{placeName}</span>
          {place?.address && <span>{place.address}</span>}
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Galeri foto ${placeName}`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 flex items-end lg:items-center justify-center lg:p-6"
    >
      {/* DESKTOP VIEWPORT */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="hidden lg:flex w-full max-w-6xl h-[86vh] rounded-2xl bg-surface-card shadow-2xl overflow-hidden flex-col border border-border-hairline text-on-surface"
      >
        <div className="px-6 py-3.5 border-b border-border-hairline flex items-center justify-between gap-4 shrink-0 bg-surface-card">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="text-lg font-extrabold text-on-surface truncate">
              {placeName}
            </h2>
            <div className="flex items-center gap-1.5 text-xs shrink-0">
              <span className="font-bold text-on-surface">{displayRating}</span>
              <RatingDots rating={numericRating} size="sm" />
              <span className="text-charcoal-subtle font-medium">({reviewCount})</span>
            </div>
            {place?.id && (
              <button
                type="button"
                aria-label={isFavorite ? 'Hapus dari favorit' : 'Simpan tempat ke favorit'}
                aria-pressed={isFavorite}
                onClick={(e) => {
                  onToggleFavorite?.(place.id, e);
                  showToast?.(
                    isFavorite ? 'Dihapus dari favorit.' : 'Tersimpan di tempat favorit.',
                  );
                }}
                className="min-w-9 min-h-9 rounded-full hover:bg-surface-container flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span
                  className={`material-symbols-outlined text-[19px] ${
                    isFavorite ? 'text-error fill-1' : 'text-on-surface'
                  }`}
                  aria-hidden="true"
                >
                  favorite
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Galeri"
            className="min-w-11 min-h-11 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface cursor-pointer transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {viewMode === 'album' ? (
          <div className="flex-1 min-h-0 flex overflow-hidden">
            <aside
              aria-label="Kategori foto"
              className="w-[272px] shrink-0 border-r border-border-hairline p-4 overflow-y-auto custom-scrollbar"
            >
              <div className="grid grid-cols-2 gap-3">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      aria-pressed={isActive}
                      className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-xl"
                    >
                      <div
                        className={`aspect-[4/3] rounded-xl overflow-hidden bg-surface-container transition-all ${
                          isActive
                            ? 'ring-2 ring-on-surface'
                            : 'border border-border-hairline group-hover:opacity-90'
                        }`}
                      >
                        <img
                          src={cat.thumb}
                          alt={cat.label}
                          width={120}
                          height={90}
                          loading="lazy"
                          decoding="async"
                          onError={handleImageError}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span
                        className={`mt-1.5 block text-xs truncate ${
                          isActive
                            ? 'font-extrabold text-on-surface'
                            : 'font-medium text-charcoal-subtle group-hover:text-on-surface'
                        }`}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            <div className="flex-1 min-h-0 p-5 overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-3 gap-2.5">
                {filteredSlides.map((slide, idx) => (
                  <button
                    key={slide.id || idx}
                    type="button"
                    onClick={() => openSingleFromGrid(slide)}
                    aria-label={`Buka foto ${slide.title || idx + 1}`}
                    className="aspect-[4/3] rounded-xl overflow-hidden bg-surface-container border border-border-hairline hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <img
                      src={slide.image}
                      alt={slide.title || `Foto ${idx + 1}`}
                      width={320}
                      height={240}
                      loading="lazy"
                      decoding="async"
                      onError={handleImageError}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex overflow-hidden">
            <aside className="w-[320px] xl:w-[340px] shrink-0 border-r border-border-hairline bg-surface-card p-5 overflow-y-auto flex flex-col gap-5">
              <button
                type="button"
                onClick={() => setViewMode('album')}
                className="min-h-10 px-4 py-1.5 rounded-full border border-on-surface/35 hover:bg-surface-container text-on-surface text-xs font-bold inline-flex items-center gap-1.5 w-fit cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  chevron_left
                </span>
                <span>Kembali ke album</span>
              </button>

              {renderDesktopInfoBody()}
            </aside>

            <div className="flex-1 min-w-0 bg-[#0b0d0c] relative flex items-center justify-center p-6 overflow-hidden select-none">
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-full bg-black/65 text-white text-xs font-semibold">
                {counterLabel} di {activeCategoryObj?.label || 'Semua Foto'}
              </div>

              <img
                src={currentSlide?.image || FALLBACK_MODAL_IMAGE}
                alt={currentSlide?.title || 'Foto tempat'}
                width={1024}
                height={680}
                decoding="async"
                onError={handleImageError}
                className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
              />

              {filteredSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Foto Sebelumnya"
                    onClick={handlePrev}
                    className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-surface-card/90 hover:bg-surface-card text-on-surface shadow-md flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
                  >
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      arrow_back
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Foto Selanjutnya"
                    onClick={handleNext}
                    className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-surface-card/90 hover:bg-surface-card text-on-surface shadow-md flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
                  >
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MOBILE VIEWPORT */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex lg:hidden w-full h-full flex-col overflow-hidden"
      >
        {viewMode === 'album' ? (
          <div className="mt-auto w-full h-[94dvh] rounded-t-3xl bg-surface-card text-on-surface flex flex-col overflow-hidden shadow-2xl">
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1 rounded-full bg-outline-variant" aria-hidden="true" />
            </div>

            <div className="px-4 pb-3 flex items-center justify-between border-b border-border-hairline shrink-0">
              <span className="w-11" aria-hidden="true" />
              <h2 className="text-base font-extrabold text-on-surface">Foto</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup Galeri"
                className="min-w-11 min-h-11 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="px-4 py-3 border-b border-border-hairline flex items-start gap-2.5 overflow-x-auto no-scrollbar shrink-0">
              {categories.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    aria-pressed={isActive}
                    className="w-[100px] shrink-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-xl"
                  >
                    <div
                      className={`aspect-[4/3] rounded-xl overflow-hidden bg-surface-container ${
                        isActive
                          ? 'ring-2 ring-on-surface'
                          : 'border border-border-hairline'
                      }`}
                    >
                      <img
                        src={cat.thumb}
                        alt={cat.label}
                        width={100}
                        height={75}
                        loading="lazy"
                        decoding="async"
                        onError={handleImageError}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span
                      className={`mt-1.5 block text-xs truncate ${
                        isActive ? 'font-extrabold text-on-surface' : 'font-medium text-charcoal-subtle'
                      }`}
                    >
                      {cat.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
              {filteredSlides[0] && (
                <button
                  type="button"
                  onClick={() => openSingleFromGrid(filteredSlides[0])}
                  aria-label={`Buka foto ${filteredSlides[0].title || 'utama'}`}
                  className="w-full aspect-[16/10] rounded-2xl overflow-hidden bg-surface-container border border-border-hairline block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <img
                    src={filteredSlides[0].image}
                    alt={filteredSlides[0].title || 'Foto tempat'}
                    width={640}
                    height={400}
                    loading="lazy"
                    decoding="async"
                    onError={handleImageError}
                    className="w-full h-full object-cover"
                  />
                </button>
              )}

              {filteredSlides.length > 1 && (
                <div className="grid grid-cols-2 gap-2.5">
                  {filteredSlides.slice(1).map((slide, idx) => (
                    <button
                      key={slide.id || idx + 1}
                      type="button"
                      onClick={() => openSingleFromGrid(slide)}
                      aria-label={`Buka foto ${slide.title || idx + 2}`}
                      className="aspect-[4/3] rounded-xl overflow-hidden bg-surface-container border border-border-hairline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <img
                        src={slide.image}
                        alt={slide.title || `Foto ${idx + 2}`}
                        width={300}
                        height={225}
                        loading="lazy"
                        decoding="async"
                        onError={handleImageError}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="w-full h-full bg-[#070908] text-white flex flex-col relative select-none">
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1 rounded-full bg-white/30" aria-hidden="true" />
            </div>

            <div className="px-3 pb-2 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMobileSheetOpen(false);
                  setViewMode('album');
                }}
                aria-label="Kembali ke album foto"
                className="min-h-11 px-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  grid_view
                </span>
                <span>Album</span>
              </button>

              <span className="text-sm font-bold text-white">{counterLabel}</span>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup Galeri"
                className="min-w-11 min-h-11 rounded-full hover:bg-white/15 flex items-center justify-center text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
              >
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="flex-1 min-h-0 relative flex items-center justify-center overflow-hidden">
              <img
                src={currentSlide?.image || FALLBACK_MODAL_IMAGE}
                alt={currentSlide?.title || 'Foto tempat'}
                width={768}
                height={576}
                decoding="async"
                onError={handleImageError}
                className="w-full h-full object-contain"
              />

              {filteredSlides.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Foto Sebelumnya"
                    onClick={handlePrev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-primary hover:bg-primary/90 text-white shadow-lg flex items-center justify-center cursor-pointer transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
                  >
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      arrow_back
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Foto Selanjutnya"
                    onClick={handleNext}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-primary hover:bg-primary/90 text-white shadow-lg flex items-center justify-center cursor-pointer transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
                  >
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </>
              )}
            </div>

            <div className="px-4 py-4 bg-gradient-to-t from-black via-black/90 to-black/40 shrink-0 flex flex-col gap-1.5">
              {reviewMeta ? (
                <>
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-fixed text-xs font-bold flex items-center justify-center shrink-0">
                      {reviewMeta.initials || 'M'}
                    </div>
                    <span className="text-sm font-bold text-white truncate">
                      {reviewMeta.author}
                    </span>
                  </div>
                  <RatingDots rating={reviewMeta.score} size="sm" />
                </>
              ) : (
                <p className="text-sm font-bold text-white truncate">
                  {currentSlide?.title || placeName}
                </p>
              )}

              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-white/85 truncate flex-1 min-w-0">
                  {reviewMeta?.text || currentSlide?.desc || currentSlide?.badge || placeName}
                </p>
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(true)}
                  className="text-xs font-bold text-white underline underline-offset-4 shrink-0 py-1 px-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
                >
                  Selengkapnya
                </button>
              </div>
            </div>

            {mobileSheetOpen && (
              <div
                onClick={() => setMobileSheetOpen(false)}
                className="fixed inset-0 z-50 bg-black/50 flex items-end"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-h-[75dvh] rounded-t-3xl bg-surface-card text-on-surface p-5 overflow-y-auto shadow-2xl flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-10" aria-hidden="true" />
                    <span className="w-10 h-1 rounded-full bg-outline-variant" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => setMobileSheetOpen(false)}
                      aria-label="Tutup detail foto"
                      className="min-w-10 min-h-10 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>

                  {renderDesktopInfoBody()}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
