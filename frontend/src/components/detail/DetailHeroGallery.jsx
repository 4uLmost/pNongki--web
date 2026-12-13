import React from 'react';

const FALLBACK_GALLERY_IMAGE =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80';

export default function DetailHeroGallery({
  dynamicSlides = [],
  allSlides = [],
  currentSlideIndex = 0,
  handlePrevSlide,
  handleNextSlide,
  openLightboxSingle,
  openLightboxAlbum,
  openLightboxWithIndex,
}) {
  const pool = allSlides.length > 0 ? allSlides : dynamicSlides;
  const primarySlide = dynamicSlides[0] || pool[0];
  const secondarySlides = pool
    .filter((s) => s?.image && s.image !== primarySlide?.image)
    .slice(0, 2);
  const totalPhotos = Math.max(pool.length, dynamicSlides.length, primarySlide ? 1 : 0);

  const handleImageError = (e) => {
    if (e.currentTarget.src !== FALLBACK_GALLERY_IMAGE) {
      e.currentTarget.src = FALLBACK_GALLERY_IMAGE;
    }
  };

  const openPhotoAt = (targetImage, fallbackIdx = 0) => {
    const foundIdx = targetImage
      ? pool.findIndex((s) => s.image === targetImage)
      : -1;
    const resolvedIdx = foundIdx !== -1 ? foundIdx : fallbackIdx;
    if (openLightboxSingle) {
      openLightboxSingle(resolvedIdx);
      return;
    }
    openLightboxWithIndex?.(resolvedIdx);
  };

  const handleOpenAlbum = () => {
    if (openLightboxAlbum) {
      openLightboxAlbum();
      return;
    }
    openLightboxWithIndex?.(0);
  };

  return (
    <section className="w-full" aria-label="Galeri Foto Tempat">
      {/* Desktop: unified 2-column photo collage */}
      <div className="hidden lg:grid grid-cols-12 gap-1.5 h-[420px] xl:h-[450px] rounded-2xl overflow-hidden bg-surface-container border border-border-hairline shadow-xs">
        <div
          className={`${
            secondarySlides.length > 0 ? 'col-span-8' : 'col-span-12'
          } relative h-full overflow-hidden group`}
        >
          <button
            type="button"
            onClick={() => openPhotoAt(primarySlide?.image, 0)}
            aria-label={`Lihat foto utama ${primarySlide?.title || 'tempat'}`}
            className="w-full h-full block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary"
          >
            <img
              alt={primarySlide?.title || 'Foto utama tempat'}
              src={primarySlide?.image || FALLBACK_GALLERY_IMAGE}
              width={960}
              height={600}
              fetchPriority="high"
              decoding="async"
              onError={handleImageError}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
          </button>

          {totalPhotos > 0 && (
            <button
              type="button"
              onClick={handleOpenAlbum}
              aria-label={`Buka album galeri berisi ${totalPhotos} foto`}
              className="absolute bottom-3.5 right-3.5 min-h-10 px-3.5 py-1.5 rounded-full bg-inverse-surface/90 hover:bg-black text-inverse-on-surface text-xs font-bold inline-flex items-center gap-1.5 shadow-md border border-white/15 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                photo_library
              </span>
              <span>{totalPhotos}</span>
            </button>
          )}
        </div>

        {secondarySlides.length > 0 && (
          <div
            className={`col-span-4 grid ${
              secondarySlides.length >= 2 ? 'grid-rows-2' : 'grid-rows-1'
            } gap-1.5 h-full`}
          >
            {secondarySlides.map((slide, idx) => (
              <button
                key={slide.id || `secondary-${idx}`}
                type="button"
                onClick={() => openPhotoAt(slide.image, idx + 1)}
                aria-label={`Buka foto ${slide.title || idx + 2}`}
                className="relative w-full h-full overflow-hidden group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-primary"
              >
                <img
                  alt={slide.title || `Foto tempat ${idx + 2}`}
                  src={slide.image || FALLBACK_GALLERY_IMAGE}
                  width={480}
                  height={225}
                  loading="lazy"
                  decoding="async"
                  onError={handleImageError}
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mobile & Tablet: full-width clean carousel with circular arrow and count badge */}
      <div className="lg:hidden relative rounded-2xl overflow-hidden aspect-[4/3] sm:aspect-[16/10] bg-surface-container border border-border-hairline shadow-xs select-none">
        {dynamicSlides.map((slide, idx) => {
          const isPrimary = idx === 0;
          const isVisible = idx === currentSlideIndex;
          return (
            <button
              key={slide.id || idx}
              type="button"
              onClick={() => openPhotoAt(slide.image, idx)}
              aria-label={`Perbesar foto ${slide.title || idx + 1}`}
              tabIndex={isVisible ? 0 : -1}
              className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
                isVisible
                  ? 'opacity-100 z-10 pointer-events-auto'
                  : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <img
                alt={slide.title || 'Foto tempat'}
                src={slide.image || FALLBACK_GALLERY_IMAGE}
                width={768}
                height={576}
                fetchPriority={isPrimary ? 'high' : 'low'}
                loading={isPrimary ? undefined : 'lazy'}
                decoding="async"
                onError={handleImageError}
                className="w-full h-full object-cover"
              />
            </button>
          );
        })}

        {dynamicSlides.length > 1 && currentSlideIndex > 0 && (
          <button
            type="button"
            aria-label="Foto Sebelumnya"
            onClick={handlePrevSlide}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-inverse-surface/90 hover:bg-black text-inverse-on-surface flex items-center justify-center shadow-md border border-white/15 cursor-pointer transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
        )}

        {dynamicSlides.length > 1 && (
          <button
            type="button"
            aria-label="Foto Selanjutnya"
            onClick={handleNextSlide}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-inverse-surface/90 hover:bg-black text-inverse-on-surface flex items-center justify-center shadow-md border border-white/15 cursor-pointer transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        )}

        {totalPhotos > 0 && (
          <button
            type="button"
            onClick={handleOpenAlbum}
            aria-label={`Buka album galeri berisi ${totalPhotos} foto`}
            className="absolute bottom-3 right-3 z-20 min-h-10 px-3.5 py-1.5 rounded-full bg-inverse-surface/90 hover:bg-black text-inverse-on-surface text-xs font-bold inline-flex items-center gap-1.5 shadow-md border border-white/15 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              photo_library
            </span>
            <span>{totalPhotos}</span>
          </button>
        )}
      </div>
    </section>
  );
}
