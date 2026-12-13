import React from 'react';

const FALLBACK_GALLERY_IMAGE =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80';

export default function DetailHeroGallery({
  dynamicSlides = [],
  currentSlideIndex = 0,
  currentSlide,
  setIsCarouselHovered,
  handlePrevSlide,
  handleNextSlide,
  handleGoToSlide,
  openLightboxWithIndex,
  openLightboxWithImage,
}) {
  const venueSlides = dynamicSlides.filter((s) => s.category === 'venue');
  const card1Slide = venueSlides[1] || dynamicSlides[1] || dynamicSlides[0];
  const physicalMenuSlide = dynamicSlides.find((s) => s.category === 'physical_menu');
  const card2Slide = physicalMenuSlide || venueSlides[2] || dynamicSlides[2] || dynamicSlides[0];
  const card3Slide = venueSlides[3] || dynamicSlides[3] || dynamicSlides[0];

  const handleImageError = (e) => {
    if (e.currentTarget.src !== FALLBACK_GALLERY_IMAGE) {
      e.currentTarget.src = FALLBACK_GALLERY_IMAGE;
    }
  };

  return (
    <section className="w-full" aria-label="Galeri Foto Tempat">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 flex flex-col gap-2.5">
          <div
            className="relative rounded-2xl md:rounded-3xl overflow-hidden aspect-[16/10] bg-surface-container shadow-xs group select-none border border-border-hairline"
            onMouseEnter={() => setIsCarouselHovered(true)}
            onMouseLeave={() => setIsCarouselHovered(false)}
          >
            <div className="w-full h-full relative overflow-hidden">
              {dynamicSlides.map((slide, idx) => {
                const isPrimary = idx === 0;
                return (
                  <div
                    key={slide.id || idx}
                    className={`absolute inset-0 transition-opacity duration-500 ease-out ${
                      idx === currentSlideIndex
                        ? 'opacity-100 z-10 pointer-events-auto'
                        : 'opacity-0 z-0 pointer-events-none'
                    }`}
                  >
                    <img
                      alt={slide.title || 'Foto tempat'}
                      width={960}
                      height={600}
                      fetchPriority={isPrimary ? 'high' : 'low'}
                      loading={isPrimary ? undefined : 'lazy'}
                      decoding="async"
                      onError={handleImageError}
                      className="w-full h-full object-cover"
                      src={slide.image || FALLBACK_GALLERY_IMAGE}
                    />
                  </div>
                );
              })}
            </div>

            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none z-10" />

            <div className="absolute top-4 left-4 z-20 pointer-events-auto">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/70 text-white text-xs font-semibold border border-white/15 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-primary-container" aria-hidden="true" />
                <span>{currentSlideIndex + 1} / {dynamicSlides.length}</span>
              </div>
            </div>

            {dynamicSlides.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Foto Sebelumnya"
                  onClick={handlePrevSlide}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition-all opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 hover:scale-105 active:scale-95 border border-white/25 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
                >
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">chevron_left</span>
                </button>
                <button
                  type="button"
                  aria-label="Foto Selanjutnya"
                  onClick={handleNextSlide}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center transition-all opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 hover:scale-105 active:scale-95 border border-white/25 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
                >
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">chevron_right</span>
                </button>
              </>
            )}

            {currentSlide && (
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3 pointer-events-none z-20">
                <div className="text-white flex flex-col gap-1 max-w-[85%]">
                  <span className="bg-primary-container text-on-primary-fixed text-[10px] px-2.5 py-0.5 rounded-full w-fit uppercase font-bold tracking-wider">
                    {currentSlide.badge}
                  </span>
                  <h2 className="text-lg md:text-xl font-bold text-white drop-shadow-sm">
                    {currentSlide.title}
                  </h2>
                </div>
                <span className="hidden sm:inline-flex bg-black/70 text-white px-3 py-1.5 rounded-full text-xs font-semibold items-center gap-1.5 border border-white/15 shrink-0">
                  <span className="material-symbols-outlined text-[15px] text-primary-container" aria-hidden="true">photo_camera</span>
                  <span>{currentSlide.tag}</span>
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => {
              const idx = dynamicSlides.findIndex((s) => s.image === card1Slide?.image);
              if (idx !== -1) handleGoToSlide(idx);
            }}
            aria-label={`Tampilkan foto ${card1Slide?.title || 'Area Santai'}`}
            className="relative text-left rounded-2xl overflow-hidden aspect-[16/10] lg:aspect-[16/7] bg-surface-container shadow-2xs group cursor-pointer border border-border-hairline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <img
              alt={card1Slide?.title || 'Area Santai'}
              width={480}
              height={210}
              loading="lazy"
              decoding="async"
              onError={handleImageError}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              src={card1Slide?.image || FALLBACK_GALLERY_IMAGE}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
            <span className="absolute bottom-2.5 left-3 right-3 text-xs md:text-sm font-semibold text-white drop-shadow line-clamp-1">
              {card1Slide?.title || 'Area Santai'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (physicalMenuSlide?.image) {
                if (openLightboxWithImage) {
                  openLightboxWithImage(physicalMenuSlide.image);
                } else {
                  const idx = dynamicSlides.findIndex((s) => s.image === physicalMenuSlide.image);
                  if (idx !== -1) openLightboxWithIndex(idx);
                }
              } else {
                const idx = dynamicSlides.findIndex((s) => s.image === card2Slide?.image);
                if (idx !== -1) handleGoToSlide(idx);
              }
            }}
            aria-label={physicalMenuSlide ? 'Buka foto buku menu fisik' : `Tampilkan foto ${card2Slide?.title || 'Suasana Tempat'}`}
            className="relative text-left rounded-2xl overflow-hidden aspect-[16/10] lg:aspect-[16/7] bg-surface-container shadow-2xs group cursor-pointer border border-border-hairline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <img
              alt={physicalMenuSlide ? 'Buku Menu Fisik' : card2Slide?.title || 'Suasana Tempat'}
              width={480}
              height={210}
              loading="lazy"
              decoding="async"
              onError={handleImageError}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              src={card2Slide?.image || FALLBACK_GALLERY_IMAGE}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            <div className="absolute top-2.5 left-2.5">
              <span className="bg-black/70 text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-white/15">
                {physicalMenuSlide ? 'Menu Fisik' : card2Slide?.badge || 'Suasana'}
              </span>
            </div>
            <span className="absolute bottom-2.5 left-3 right-3 text-xs md:text-sm font-semibold text-white drop-shadow line-clamp-1">
              {physicalMenuSlide ? 'Buku Menu Fisik' : card2Slide?.title || 'Suasana Tempat'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openLightboxWithIndex(0)}
            aria-label="Lihat semua galeri foto tempat"
            className="relative rounded-2xl overflow-hidden aspect-[16/10] lg:aspect-[16/7] bg-surface-container shadow-2xs group cursor-pointer border border-border-hairline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <img
              alt={card3Slide?.title || 'Area Tambahan'}
              width={480}
              height={210}
              loading="lazy"
              decoding="async"
              onError={handleImageError}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              src={card3Slide?.image || FALLBACK_GALLERY_IMAGE}
            />
            <div className="absolute inset-0 bg-black/65 group-hover:bg-black/75 transition-colors flex items-center justify-center flex-col gap-1 text-center p-2">
              <span className="material-symbols-outlined text-[24px] text-white" aria-hidden="true">grid_view</span>
              <span className="text-xs md:text-sm font-bold text-white">
                {dynamicSlides.length > 3 ? `+${dynamicSlides.length - 2} Foto Lainnya` : 'Lihat Galeri Foto'}
              </span>
              <span className="text-[11px] text-white/90 hidden sm:block">Fasilitas, Menu & Suasana</span>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
