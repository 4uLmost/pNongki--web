import React from 'react';
import { getPlaceCategoryLabels } from '../tambah-tempat/tambahTempatData';

const STATUS_BADGES = {
  CONFIRMED: {
    label: 'Menunggu Hadir',
    className: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  COMPLETED: {
    label: 'Selesai',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  CANCELLED: {
    label: 'Dibatalkan',
    className: 'bg-red-50 text-red-800 border-red-200',
  },
};

export default function OwnerOverviewTab({
  currentPlace,
  reservations = [],
  setActiveTab,
}) {
  const facilities = Array.isArray(currentPlace?.facilities) ? currentPlace.facilities : [];
  const venuePhotosCount = Array.isArray(currentPlace?.venue_photos)
    ? currentPlace.venue_photos.length
    : 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
      <div className="xl:col-span-2 flex flex-col gap-6">
        <div className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-5">
          <div className="pb-3 border-b border-border-hairline">
            <h2 className="font-bold text-base text-on-surface">
              Profil Bisnis &amp; Operasional
            </h2>
            <p className="text-xs text-charcoal-subtle mt-0.5">
              Data ini tampil langsung pada halaman publik tempat Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div className="p-3.5 rounded-2xl bg-surface-container-low border border-border-hairline">
              <span className="text-charcoal-subtle block font-semibold mb-1">Kategori Tempat</span>
              <span className="font-bold text-on-surface text-sm">
                {getPlaceCategoryLabels(currentPlace).join(' · ') || '-'}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-container-low border border-border-hairline">
              <span className="text-charcoal-subtle block font-semibold mb-1">Kisaran Harga</span>
              <span className="font-bold text-on-surface text-sm">
                {currentPlace?.priceRange || 'Belum diatur'}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-container-low border border-border-hairline sm:col-span-2">
              <span className="text-charcoal-subtle block font-semibold mb-1">Deskripsi Tempat</span>
              <p className="font-medium text-on-surface leading-relaxed">
                {currentPlace?.description || 'Belum ada deskripsi. Tambahkan melalui tab Edit Profil Bisnis.'}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-container-low border border-border-hairline">
              <span className="text-charcoal-subtle block font-semibold mb-1">Kontak &amp; Instagram</span>
              <span className="font-bold text-on-surface block">
                {currentPlace?.contact_phone || 'Telepon belum diisi'}
              </span>
              <span className="text-charcoal-subtle block mt-0.5">
                {currentPlace?.instagram || 'Instagram belum diisi'}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-container-low border border-border-hairline">
              <span className="text-charcoal-subtle block font-semibold mb-1">Koordinat &amp; Galeri Foto</span>
              <span className="font-bold text-on-surface tabular-nums block">
                {Number.isFinite(Number(currentPlace?.latitude)) &&
                Number.isFinite(Number(currentPlace?.longitude))
                  ? `${Number(currentPlace.latitude).toFixed(5)}, ${Number(currentPlace.longitude).toFixed(5)}`
                  : 'Koordinat belum tersedia'}
              </span>
              <span className="text-charcoal-subtle block mt-0.5">
                {venuePhotosCount} foto area tersimpan
              </span>
            </div>
          </div>

          <div>
            <span className="text-xs font-bold text-charcoal-subtle block mb-2">
              Fasilitas Terdaftar
            </span>
            {facilities.length === 0 ? (
              <div className="p-4 rounded-2xl border border-dashed border-border-hairline bg-surface-container-low text-xs text-charcoal-subtle">
                Belum ada fasilitas terdaftar. Tambahkan di tab Edit Profil Bisnis agar muncul di pencarian filter.
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {facilities.map((facility, idx) => (
                  <span
                    key={`${facility}-${idx}`}
                    className="px-3 py-1 rounded-xl bg-surface-container-low text-on-surface font-semibold text-xs border border-border-hairline inline-flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">
                      check_circle
                    </span>
                    <span>{facility}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-hairline">
            <h2 className="font-bold text-base text-on-surface">Reservasi Terbaru</h2>
            <button
              type="button"
              onClick={() => setActiveTab('reservasi')}
              className="min-h-[44px] px-2 text-xs font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Kelola Semua
            </button>
          </div>

          {reservations.length === 0 ? (
            <div className="p-5 rounded-2xl border border-dashed border-border-hairline bg-surface-container-low text-center">
              <span className="material-symbols-outlined text-[28px] text-charcoal-subtle mb-1" aria-hidden="true">
                event_busy
              </span>
              <p className="text-xs font-semibold text-on-surface">
                Belum ada reservasi meja masuk
              </p>
              <p className="text-[11px] text-charcoal-subtle mt-1">
                Permintaan reservasi dari halaman detail tempat akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {reservations.slice(0, 3).map((res) => {
                const statusKey = String(res.status || 'CONFIRMED').toUpperCase();
                const badge = STATUS_BADGES[statusKey] || STATUS_BADGES.CONFIRMED;
                return (
                  <div
                    key={res.id}
                    className="p-3.5 rounded-2xl bg-surface-container-low border border-border-hairline flex flex-col gap-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-on-surface truncate">{res.guestName}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${badge.className}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div className="text-charcoal-subtle flex flex-wrap items-center gap-3 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">calendar_today</span>
                        <span>{res.reservationDate || res.date}, {res.reservationTime || res.time}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">group</span>
                        <span>{res.guestsCount} Orang</span>
                      </span>
                    </div>
                    {res.needs && (
                      <p className="text-on-surface bg-surface-card p-2 rounded-xl border border-border-hairline/70 line-clamp-2">
                        {res.needs}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
