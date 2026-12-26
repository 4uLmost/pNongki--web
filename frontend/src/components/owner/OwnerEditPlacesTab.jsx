import React from 'react';
import { getPlaceCategoryLabels } from '../tambah-tempat/tambahTempatData';

const FALLBACK_PLACE_IMAGE =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80';

function getModerationBadge(status) {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'pending' || normalized === 'pending_audit') {
    return {
      label: 'Menunggu Review',
      icon: 'hourglass_top',
      className: 'bg-amber-100 text-amber-900 border-amber-300',
    };
  }
  if (normalized === 'rejected') {
    return {
      label: 'Ditolak Kurasi',
      icon: 'cancel',
      className: 'bg-rose-100 text-rose-900 border-rose-300',
    };
  }
  return {
    label: 'Terverifikasi',
    icon: 'check_circle',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  };
}

export default function OwnerEditPlacesTab({
  partnerPlaces = [],
  activePlaceId = '',
  onEditPlace,
  onViewDetail,
}) {
  return (
    <section aria-label="Daftar tempat untuk diedit" className="flex flex-col gap-5">
      <div className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-on-surface tracking-tight">
            Edit Profil Bisnis &amp; Tempat
          </h1>
          <p className="text-xs sm:text-sm text-charcoal-subtle mt-1 leading-relaxed">
            Pilih kafe atau tempat mitra yang ingin Anda perbarui informasinya menggunakan halaman edit lengkap.
          </p>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-surface-container-low border border-border-hairline text-xs font-bold text-on-surface inline-flex items-center gap-2 self-start sm:self-auto shrink-0">
          <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
            storefront
          </span>
          <span className="tabular-nums">{partnerPlaces.length} Tempat Mitra</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {partnerPlaces.map((place) => {
          const isApprovedPartner =
            Boolean(place?.is_partner) && place?.partnership_status === 'approved';
          const moderation = getModerationBadge(place?.status);
          const isCurrentlySelected =
            Boolean(activePlaceId) && String(place.id) === String(activePlaceId);
          const coverSrc =
            place?.imageUrl || place?.cover_image_url || FALLBACK_PLACE_IMAGE;
          const locationText = [place?.address, place?.city]
            .filter(Boolean)
            .join(', ');
          const menuCount = Array.isArray(place?.menus) ? place.menus.length : 0;

          return (
            <article
              key={place.id}
              className={`bg-surface-card rounded-2xl sm:rounded-3xl border overflow-hidden flex flex-col transition-all shadow-xs ${
                isCurrentlySelected
                  ? 'border-on-surface/40 ring-1 ring-on-surface/10'
                  : 'border-border-hairline hover:border-on-surface/30'
              }`}
            >
              <div className="relative h-44 w-full bg-surface-container overflow-hidden border-b border-border-hairline">
                <img
                  src={coverSrc}
                  alt={place?.name ? `Foto sampul ${place.name}` : 'Foto tempat usaha'}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border ${
                      isApprovedPartner
                        ? 'bg-primary-container text-on-primary-fixed border-primary/25'
                        : 'bg-amber-50 text-amber-900 border-amber-300'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                      {isApprovedPartner ? 'verified' : 'schedule'}
                    </span>
                    <span>
                      {isApprovedPartner ? 'Mitra Resmi Aktif' : 'Menunggu Verifikasi'}
                    </span>
                  </span>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border ${moderation.className}`}
                  >
                    <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                      {moderation.icon}
                    </span>
                    <span>{moderation.label}</span>
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-charcoal-subtle block">
                    {getPlaceCategoryLabels(place).join(' · ') || 'Tempat Nongkrong'}
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-on-surface tracking-tight mt-0.5 line-clamp-1">
                    {place?.name || 'Tempat Kelolaan'}
                  </h2>
                </div>

                <p className="text-xs text-charcoal-subtle flex items-start gap-1.5 leading-relaxed line-clamp-2">
                  <span
                    className="material-symbols-outlined text-[16px] text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    location_on
                  </span>
                  <span>{locationText || 'Alamat belum diisi'}</span>
                </p>

                <div className="mt-auto pt-3 border-t border-border-hairline/70 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-charcoal-subtle">
                  <span className="inline-flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      payments
                    </span>
                    <span>{place?.priceRange || 'Harga belum diatur'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      restaurant_menu
                    </span>
                    <span>{menuCount} Menu</span>
                  </span>
                </div>

                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEditPlace?.(place)}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      edit_square
                    </span>
                    <span>Edit Tempat</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onViewDetail?.(place)}
                    className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-border-hairline hover:border-on-surface text-on-surface bg-surface-card text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      visibility
                    </span>
                    <span>Lihat Detail</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
