import React, { useEffect, useRef, useState } from 'react';

export default function LandingHero({
  onOpenSearch,
  onOpenAi,
}) {
  const sentinelRef = useRef(null);
  const [isStuck, setIsStuck] = useState(false);
  const [isSearchVisible, setIsSearchVisible] = useState(true);

  useEffect(() => {
    let lastY = typeof window !== 'undefined' ? window.scrollY : 0;

    const handleScroll = () => {
      const sentinel = sentinelRef.current;
      const currentY = window.scrollY;
      const headerHeight = window.innerWidth >= 1024 ? 80 : 64;
      const sentinelTop = sentinel ? sentinel.getBoundingClientRect().top : 0;
      const stuck = sentinelTop <= headerHeight;

      setIsStuck(stuck);

      if (!stuck) {
        setIsSearchVisible(true);
        lastY = currentY;
        return;
      }

      const delta = currentY - lastY;
      if (Math.abs(delta) < 10) return;

      if (delta < 0) {
        setIsSearchVisible(true);
      } else if (sentinelTop < headerHeight - 40) {
        setIsSearchVisible(false);
      }
      lastY = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  return (
    <>
      <section className="w-full max-w-[1280px] mx-auto px-4 md:px-8 lg:px-12 pt-10 md:pt-14 pb-5 md:pb-6 text-center flex flex-col items-center">
        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[48px] font-bold text-on-surface max-w-4xl tracking-tight leading-tight">
          Mau Ke Mana Hari Ini?
        </h1>
      </section>

      <div ref={sentinelRef} className="w-full h-0" aria-hidden="true" />

      <div
        aria-hidden={!isSearchVisible}
        className={`sticky top-16 lg:top-20 z-30 w-full border-b transition-[transform,opacity,background-color,border-color,box-shadow] duration-200 ease-out motion-reduce:transition-none ${
          isStuck
            ? 'bg-surface/95 backdrop-blur-md border-border-hairline shadow-xs'
            : 'bg-transparent border-transparent'
        } ${
          isSearchVisible
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 lg:px-12 py-2.5 md:py-3 flex justify-center">
          <div className="w-full max-w-[680px] rounded-full bg-surface-card border border-on-surface/20 hover:border-on-surface/35 has-[>button:first-child:focus-visible]:outline-2 has-[>button:first-child:focus-visible]:outline-offset-2 has-[>button:first-child:focus-visible]:outline-primary shadow-xs flex items-center gap-2 p-1.5 pl-4 sm:pl-5 transition-colors">
            <button
              type="button"
              onClick={onOpenSearch}
              tabIndex={isSearchVisible ? 0 : -1}
              aria-label="Cari kafe nugas, spot nongkrong, atau fasilitas"
              className="flex-1 min-w-0 min-h-[44px] flex items-center gap-3 text-left rounded-full cursor-pointer focus:outline-none"
            >
              <span
                className="material-symbols-outlined text-[21px] text-on-surface shrink-0"
                aria-hidden="true"
              >
                search
              </span>
              <span className="text-sm text-charcoal-subtle truncate">
                Cari kafe nugas, spot nongkrong, atau fasilitas...
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenAi}
              tabIndex={isSearchVisible ? 0 : -1}
              aria-label="Tanya AI"
              title="Tanya AI"
              className="shrink-0 min-w-11 min-h-[44px] px-3 sm:px-5 rounded-full bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-xs active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
        </div>
      </div>

      <div className="w-full h-9 md:h-12" aria-hidden="true" />
    </>
  );
}

