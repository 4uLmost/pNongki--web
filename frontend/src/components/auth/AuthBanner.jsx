import React from 'react';

export default function AuthBanner() {
  return (
    <div className="lg:col-span-5 order-2 lg:order-1 relative rounded-3xl overflow-hidden min-h-[260px] lg:min-h-[540px] flex flex-col justify-end p-6 sm:p-8 shadow-xl border border-border-hairline">
      <img
        src="https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=80"
        alt="Suasana kafe untuk nugas dan nongkrong bersama"
        width={1200}
        height={900}
        className="absolute inset-0 w-full h-full object-cover"
      />

      <div
        className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/80 to-black/60"
        aria-hidden="true"
      />

      <div className="relative z-10 py-2">
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
          Direktori Spot Kampus{' '}
          <span className="text-[#d4e684]">Sahabat pNongki!</span>
        </h2>
        <p className="text-xs sm:text-sm text-neutral-200 mt-3 leading-relaxed">
          Temukan tempat nugas, kafe santai, area olahraga, dan fasilitas publik terverifikasi dari komunitas mahasiswa.
        </p>

        <ul className="mt-5 space-y-2.5 text-xs sm:text-sm text-neutral-100">
          <li className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[#d4e684] text-[18px] shrink-0" aria-hidden="true">
              check_circle
            </span>
            <span>Info colokan, WiFi, dan jam buka terkurasi</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[#d4e684] text-[18px] shrink-0" aria-hidden="true">
              check_circle
            </span>
            <span>Kumpulkan XP kontribusi dan tukar poin hadiah</span>
          </li>
          <li className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[#d4e684] text-[18px] shrink-0" aria-hidden="true">
              check_circle
            </span>
            <span>Pantau ulasan, reservasi meja, dan diskusi komunitas</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
