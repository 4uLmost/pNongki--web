import React from 'react';

export default function AuthHeader({ onNavigate }) {
  return (
    <div className="flex items-center justify-between gap-3 w-full">
      <button
        type="button"
        onClick={() => onNavigate && onNavigate('beranda')}
        className="flex items-center min-h-11 px-1 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
        aria-label="Kembali ke beranda pNongki!"
      >
        <img
          src="/pNongki-Logo.png"
          alt="pNongki!"
          width={120}
          height={40}
          className="h-9 sm:h-10 w-auto object-contain"
        />
      </button>

      {onNavigate && (
        <button
          type="button"
          onClick={() => onNavigate('beranda')}
          className="inline-flex items-center gap-2 min-h-11 text-xs sm:text-sm font-bold text-on-surface bg-surface-card hover:bg-surface-container-high px-4 py-2.5 rounded-2xl border border-border-hairline shadow-xs transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
        >
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
            arrow_back
          </span>
          <span>Kembali ke Beranda</span>
        </button>
      )}
    </div>
  );
}
