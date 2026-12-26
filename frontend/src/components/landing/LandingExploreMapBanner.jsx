import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';

const InteractiveSpotsMap = lazy(() => import('../map/InteractiveSpotsMap'));

export default function LandingExploreMapBanner({
  places = [],
  placesCount = 0,
  userLocation,
  onNavigate,
}) {
  const mapContainerRef = useRef(null);
  const [shouldMountMap, setShouldMountMap] = useState(false);

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || shouldMountMap) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShouldMountMap(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMountMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldMountMap]);

  const handleOpenExploreMap = () => {
    onNavigate?.('explore', { openMap: true });
  };

  return (
    <section className="max-w-[1280px] mx-auto px-4 md:px-8 lg:px-12 pb-16 w-full">
      <div className="w-full bg-surface-card rounded-3xl p-6 md:p-8 shadow-xs border border-border-hairline flex flex-col md:flex-row items-center gap-8">
        <div className="md:w-1/2 flex flex-col gap-3">
          <p className="text-xs font-semibold text-charcoal-subtle tracking-wide uppercase">
            Explore Tempat
          </p>
          <h2 className="text-2xl md:text-3xl font-bold text-on-surface leading-snug">
            Jelajah Spot dengan Filter Jarak &amp; Suasana
          </h2>
          <p className="text-sm text-charcoal-subtle leading-relaxed font-normal">
            Lihat tempat nongki di sekitar mu langsung lengkap dengan status ketersediaan meja, colokan listrik, serta rute tercepat via Google Maps atau transportasi umum.
          </p>
          <div className="pt-2 flex items-center gap-4">
            <button
              onClick={() => onNavigate && onNavigate('explore')}
              className="min-h-[44px] px-6 py-3 rounded-xl bg-inverse-surface text-inverse-on-surface text-sm font-semibold hover:bg-black transition-colors flex items-center gap-2 cursor-pointer shadow-xs active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">explore</span>
              <span>Jelajahi Tempat</span>
            </button>
          </div>
        </div>

        <button
          ref={mapContainerRef}
          type="button"
          onClick={handleOpenExploreMap}
          aria-label={`Buka peta interaktif Explore (${placesCount > 0 ? `${placesCount} spot terdaftar` : 'spot terverifikasi'})`}
          className="relative isolate z-0 md:w-1/2 w-full h-64 md:h-80 rounded-2xl overflow-hidden shadow-inner border border-border-hairline hover:border-primary/60 transition-colors cursor-pointer group text-left block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <div className="w-full h-full pointer-events-none select-none bg-surface-container-low" aria-hidden="true">
            {shouldMountMap ? (
              <Suspense
                fallback={
                  <div className="w-full h-full bg-surface-container animate-pulse" />
                }
              >
                <InteractiveSpotsMap
                  places={places}
                  userLocation={userLocation}
                  interactive={false}
                />
              </Suspense>
            ) : (
              <div className="w-full h-full bg-surface-container/60" />
            )}
          </div>

          <span className="pointer-events-none absolute top-3 left-3 z-10 bg-inverse-surface/95 text-inverse-on-surface px-3 py-1.5 rounded-xl shadow-md inline-flex items-center gap-1.5 border border-white/10 text-xs font-semibold">
            <span className="material-symbols-outlined text-[16px] text-primary-container" aria-hidden="true">location_on</span>
            <span>{placesCount > 0 ? `${placesCount} Spot Terdaftar` : 'Spot Terverifikasi'}</span>
          </span>

          <span className="pointer-events-none absolute bottom-3 right-3 z-10 bg-primary-container text-on-surface group-hover:bg-accent-hover px-3.5 py-2 rounded-xl shadow-md inline-flex items-center gap-1.5 text-xs font-bold transition-colors">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">open_in_new</span>
            <span>Buka Peta Explore</span>
          </span>
        </button>
      </div>
    </section>
  );
}

