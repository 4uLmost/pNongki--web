import React from 'react';

export default function LandingHero({
  onOpenSearch,
  onOpenAi,
}) {
  return (
    <div className="relative w-full">
      <section className="max-w-[1280px] mx-auto px-4 md:px-8 lg:px-12 pt-10 pb-12 md:pt-14 md:pb-16 text-center flex flex-col items-center">
        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[48px] font-bold text-on-surface max-w-4xl tracking-tight leading-tight mb-8">
          Mau Ke Mana Hari Ini?
        </h1>

        <div className="w-full max-w-[680px] rounded-full bg-surface-card border border-on-surface/20 hover:border-on-surface/35 has-[>button:first-child:focus-visible]:outline-2 has-[>button:first-child:focus-visible]:outline-offset-2 has-[>button:first-child:focus-visible]:outline-primary shadow-xs flex items-center gap-2 p-1.5 pl-4 sm:pl-5 transition-colors">
          <button
            type="button"
            onClick={onOpenSearch}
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
      </section>
    </div>
  );
}

