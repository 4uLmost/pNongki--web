import React, { useId } from 'react';
import { getPlaceCategoryLabels } from '../tambah-tempat/tambahTempatData';

const FALLBACK_PLACE_IMG =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80';

export default function AdminPartnershipTab({
  places = [],
  filteredPartnerPlaces,
  partnerFilter,
  setPartnerFilter,
  partnerSearch,
  setPartnerSearch,
  pendingPartnerCount,
  activePartnerCount,
  isLoading,
  error,
  onRetry,
  actionLoadingId,
  onRequestModeratePartnership,
  onRequestDeletePartnership,
  onPreviewPlace,
}) {
  const searchInputId = useId();

  return (
    <div>
      <search className="flex flex-col gap-3 mb-6">
        <div className="relative w-full">
          <label htmlFor={searchInputId} className="sr-only">
            Cari tempat mitra atau pemohon
          </label>
          <span
            className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-charcoal-subtle pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            id={searchInputId}
            type="search"
            placeholder="Cari tempat mitra..."
            value={partnerSearch}
            onChange={(e) => setPartnerSearch(e.target.value)}
            className="w-full min-h-11 pl-9 pr-3 py-2 rounded-xl bg-surface-card border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'pending', label: 'Pengajuan Pending', count: pendingPartnerCount },
            { key: 'active', label: 'Mitra Aktif', count: activePartnerCount },
            { key: 'rejected', label: 'Ditolak / Riwayat', count: places.filter((p) => p.partnership_status === 'rejected').length },
            { key: 'all', label: 'Semua Tempat', count: places.length },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={partnerFilter === item.key}
              onClick={() => setPartnerFilter(item.key)}
              className={`min-h-11 px-3.5 py-2 rounded-full text-xs font-bold transition-colors flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                partnerFilter === item.key
                  ? 'bg-inverse-surface text-inverse-on-surface'
                  : 'bg-surface-card hover:bg-surface-container text-charcoal-subtle border border-border-hairline'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                  partnerFilter === item.key
                    ? 'bg-white/20 text-white'
                    : 'bg-surface-container text-on-surface'
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>
      </search>

      {isLoading ? (
        <div className="py-20 text-center" aria-busy="true">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin" aria-hidden="true">
            progress_activity
          </span>
          <p className="text-xs font-semibold text-charcoal-subtle mt-2">
            Memuat data kemitraan dan klaim bisnis...
          </p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="py-12 text-center bg-surface-card border border-dashed border-error/40 rounded-3xl p-8 flex flex-col items-center gap-3"
        >
          <div className="w-14 h-14 rounded-2xl bg-error/10 text-error flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">wifi_off</span>
          </div>
          <h2 className="text-base font-bold text-on-surface">Gagal Memuat Data Kemitraan</h2>
          <p className="text-xs text-charcoal-subtle max-w-md">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 mt-2 px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-fixed hover:bg-accent-hover font-bold text-xs inline-flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : filteredPartnerPlaces.length === 0 ? (
        <div className="py-16 text-center bg-surface-card border border-dashed border-border-hairline rounded-3xl p-8">
          <div className="w-14 h-14 rounded-2xl bg-surface-container text-primary flex items-center justify-center mx-auto mb-3">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">handshake</span>
          </div>
          <h2 className="text-base font-bold text-on-surface mb-1">
            Tidak Ada Pengajuan Kemitraan
          </h2>
          <p className="text-xs text-charcoal-subtle max-w-sm mx-auto">
            {partnerFilter === 'pending'
              ? 'Saat ini belum ada pengajuan kemitraan baru yang menunggu persetujuan.'
              : 'Tidak ada data tempat mitra yang sesuai dengan filter pencarian.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPartnerPlaces.map((place) => {
            const isPendingPartner = place.partnership_status === 'pending';
            const isOfficialPartner = Boolean(place.is_partner) && place.partnership_status === 'approved';
            const isCurrentActionLoading = actionLoadingId === place.id;
            const claim = place.latestClaim;

            return (
              <div
                key={place.id}
                className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 hover:border-outline-variant/60 transition-colors flex flex-col gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
              >
                <div className="flex items-start gap-4 w-full min-w-0">
                  <img
                    src={place.cover_image_url || place.imageUrl || FALLBACK_PLACE_IMG}
                    alt={`Foto ${place.name}`}
                    width={96}
                    height={96}
                    loading="lazy"
                    decoding="async"
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover shrink-0 border border-border-hairline bg-surface-container"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_PLACE_IMG;
                    }}
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-base font-extrabold text-on-surface truncate">
                          {place.name}
                        </h2>
                        <p className="text-xs text-charcoal-subtle flex items-center gap-1 mt-0.5 truncate">
                          <span className="material-symbols-outlined text-[14px] shrink-0 text-charcoal-subtle" aria-hidden="true">
                            location_on
                          </span>
                          <span className="truncate">{place.address}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center sm:justify-end gap-1.5 shrink-0">
                        {getPlaceCategoryLabels(place).map((catLabel) => (
                          <span
                            key={catLabel}
                            className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide bg-surface-container text-primary"
                          >
                            {catLabel}
                          </span>
                        ))}

                        {isOfficialPartner ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">verified</span>
                            <span>MITRA RESMI AKTIF</span>
                          </span>
                        ) : isPendingPartner ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600" aria-hidden="true" />
                            <span>Pengajuan Mitra Pending</span>
                          </span>
                        ) : place.partnership_status === 'rejected' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                            <span className="material-symbols-outlined text-[12px]" aria-hidden="true">cancel</span>
                            <span>Pengajuan Ditolak</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-surface-container text-charcoal-subtle">
                            <span>Belum Mengajukan Mitra</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-2 text-[11px] text-charcoal-subtle">
                      <span className="font-bold text-on-surface tabular-nums">
                        Rating {Number(place.rating) > 0 ? Number(place.rating).toFixed(1) : '0'} ({place.reviewCount || 0})
                      </span>
                      {(claim || place.ownerEmail) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-on-surface truncate">
                            {claim
                              ? `PIC: ${claim.contactPerson} (${claim.whatsappNumber})`
                              : `Owner: ${place.ownerName || place.ownerEmail}`}
                          </span>
                        </>
                      )}
                    </div>
                    {claim?.adminNotes && (
                      <p className="text-[11px] text-charcoal-subtle mt-1 line-clamp-2">
                        {claim.adminNotes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full pt-3 border-t border-border-hairline justify-end">
                  <button
                    type="button"
                    onClick={() => onPreviewPlace(place)}
                    className="min-h-11 px-3.5 py-2 rounded-xl border border-border-hairline hover:bg-surface-container text-xs font-bold text-on-surface transition-colors flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                      map
                    </span>
                    <span>Pratinjau &amp; Peta</span>
                  </button>

                  {isPendingPartner && (
                    <>
                      <button
                        type="button"
                        disabled={isCurrentActionLoading}
                        onClick={() =>
                          onRequestModeratePartnership(place, 'rejected', false)
                        }
                        className="min-h-11 px-3.5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
                        <span>Tolak</span>
                      </button>

                      <button
                        type="button"
                        disabled={isCurrentActionLoading}
                        onClick={() =>
                          onRequestModeratePartnership(place, 'approved', true)
                        }
                        className="min-h-11 px-4 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed text-xs font-extrabold shadow-xs transition-colors disabled:opacity-50 flex items-center gap-1.5"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">handshake</span>
                        <span>Terima Kemitraan</span>
                      </button>
                    </>
                  )}

                  {isOfficialPartner && (
                    <>
                      <button
                        type="button"
                        disabled={isCurrentActionLoading}
                        onClick={() =>
                          onRequestModeratePartnership(place, 'none', false)
                        }
                        className="min-h-11 px-3 py-2 rounded-xl border border-border-hairline hover:bg-rose-50 hover:text-rose-800 hover:border-rose-300 text-xs font-semibold text-charcoal-subtle transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">do_not_disturb_on</span>
                        <span>Cabut Status Mitra</span>
                      </button>

                      {onRequestDeletePartnership && (
                        <button
                          type="button"
                          disabled={isCurrentActionLoading}
                          onClick={() => onRequestDeletePartnership(place)}
                          className="min-h-11 px-3 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold transition-colors disabled:opacity-50 flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                          <span>Hapus Kemitraan</span>
                        </button>
                      )}
                    </>
                  )}

                  {!isOfficialPartner && !isPendingPartner && (
                    <>
                      <button
                        type="button"
                        disabled={isCurrentActionLoading}
                        onClick={() =>
                          onRequestModeratePartnership(place, 'approved', true)
                        }
                        className="min-h-11 px-3.5 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-xs font-bold text-on-primary-fixed transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">verified</span>
                        <span>Resmikan Mitra</span>
                      </button>

                      {onRequestDeletePartnership && place.partnership_status === 'rejected' && (
                        <button
                          type="button"
                          disabled={isCurrentActionLoading}
                          onClick={() => onRequestDeletePartnership(place)}
                          className="min-h-11 px-3 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold transition-colors disabled:opacity-50 flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                          <span>Hapus</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

