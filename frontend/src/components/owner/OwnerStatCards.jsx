import React from 'react';

export default function OwnerStatCards({
  currentPlace,
  reservations = [],
  pendingCount,
  activeTab = 'ringkasan',
}) {
  if (
    activeTab === 'operasional' ||
    activeTab === 'promosi' ||
    activeTab === 'profil'
  ) {
    return null;
  }

  const pendingReservationsCount =
    pendingCount !== undefined && pendingCount !== null
      ? pendingCount
      : reservations.filter(
          (r) => String(r.status || '').toUpperCase() === 'CONFIRMED',
        ).length;
  const menuCount = Array.isArray(currentPlace?.menus) ? currentPlace.menus.length : 0;
  const ratingValue = Number(currentPlace?.rating) || 0;
  const reviewCount = Number(currentPlace?.reviewCount ?? 0);

  const isSummaryTab = activeTab === 'ringkasan';
  const showReservations = isSummaryTab || activeTab === 'reservasi';
  const showMenu = isSummaryTab || activeTab === 'menu';
  const showHours = isSummaryTab || activeTab === 'profil';
  const showRating = isSummaryTab || activeTab === 'ulasan';

  return (
    <section
      aria-label="Ringkasan status tempat"
      className={
        isSummaryTab
          ? 'grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4'
          : 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4'
      }
    >
      {showReservations && (
        <div className="p-4 rounded-2xl bg-surface-card border border-border-hairline flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-container text-on-primary-fixed flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">event_seat</span>
          </div>
          <div className="min-w-0">
            <span className="text-[11px] text-charcoal-subtle font-semibold block">
              Reservasi Menunggu
            </span>
            <span className="text-sm sm:text-base font-extrabold text-on-surface tabular-nums block">
              {pendingReservationsCount} Permintaan
            </span>
          </div>
        </div>
      )}

      {showMenu && (
        <div className="p-4 rounded-2xl bg-surface-card border border-border-hairline flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-container-low text-on-surface flex items-center justify-center shrink-0 border border-border-hairline">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">restaurant_menu</span>
          </div>
          <div className="min-w-0">
            <span className="text-[11px] text-charcoal-subtle font-semibold block">
              Daftar Menu
            </span>
            <span className="text-sm sm:text-base font-extrabold text-on-surface tabular-nums block">
              {menuCount} Item
            </span>
          </div>
        </div>
      )}

      {showHours && (
        <div className="p-4 rounded-2xl bg-surface-card border border-border-hairline flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-container-low text-on-surface flex items-center justify-center shrink-0 border border-border-hairline">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">schedule</span>
          </div>
          <div className="min-w-0">
            <span className="text-[11px] text-charcoal-subtle font-semibold block">
              Jam Operasional
            </span>
            <span className="text-sm sm:text-base font-extrabold text-on-surface truncate block">
              {currentPlace?.openStatus || 'Belum diatur'}
            </span>
          </div>
        </div>
      )}

      {showRating && (
        <div className="p-4 rounded-2xl bg-surface-card border border-border-hairline flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-container-low text-on-surface flex items-center justify-center shrink-0 border border-border-hairline">
            <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">star</span>
          </div>
          <div className="min-w-0">
            <span className="text-[11px] text-charcoal-subtle font-semibold block">
              Rating Pengunjung
            </span>
            <span className="text-sm sm:text-base font-extrabold text-on-surface tabular-nums block">
              {ratingValue > 0 ? ratingValue.toFixed(1) : 'Belum ada'} ({reviewCount} Ulasan)
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
