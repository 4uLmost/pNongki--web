import React from 'react';

export default function AuthBanner({ onNavigate }) {
  return (
    <div className="w-full md:w-2/5 relative overflow-hidden bg-[#1b1d19] flex flex-col p-5 sm:p-8 lg:p-10 select-none">
      <img
        src="https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=80"
        alt="Suasana kafe untuk nugas dan nongkrong bersama"
        width={1200}
        height={900}
        className="absolute inset-0 w-full h-full object-cover"
      />

      <div
        className="absolute inset-0 bg-gradient-to-br from-[#141612]/92 via-[#1c1f19]/88 to-[#242424]/85"
        aria-hidden="true"
      />

      {onNavigate && (
        <div className="relative z-10 w-full flex justify-start mb-6 md:mb-0">
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            className="inline-flex items-center gap-2 min-h-11 text-xs sm:text-sm font-bold text-on-surface bg-white/95 hover:bg-white px-4 py-2 rounded-2xl shadow-md transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4e684]"
          >
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
              arrow_back
            </span>
            <span>Kembali ke Beranda</span>
          </button>
        </div>
      )}

      <div className="relative z-10 w-full max-w-lg my-auto px-2 sm:px-3 py-4 md:py-12">
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('beranda')}
          className="inline-flex items-center bg-white/95 hover:bg-white px-3.5 py-2 rounded-2xl shadow-md mb-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4e684]"
          aria-label="Kembali ke beranda pNongki!"
        >
          <img
            src="/pNongki-Logo.png"
            alt="pNongki!"
            width={110}
            height={36}
            className="h-7 sm:h-8 w-auto object-contain"
          />
        </button>

        <span className="text-[11px] font-bold text-[#d4e684] tracking-wider uppercase block">
          DIREKTORI SPOT KAMPUS
        </span>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-snug mt-3">
          Selamat datang di{' '}
          <span className="text-[#d4e684]">pNongki</span>
        </h2>
      </div>
    </div>
  );
}
