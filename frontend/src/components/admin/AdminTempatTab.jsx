import React, { useId } from 'react';
import { getPlaceCategoryLabels } from '../tambah-tempat/tambahTempatData';

const FALLBACK_PLACE_IMG =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80';

export default function AdminTempatTab({
  places = [],
  filteredTempatPlaces,
  tempatFilter,
  setTempatFilter,
  tempatSearch,
  setTempatSearch,
  pendingTempatCount,
  isLoading,
  error,
  onRetry,
  actionLoadingId,
  onRequestModeratePlace,
  onPreviewPlace,
}) {
  const searchInputId = useId();

  return (
    <div>
      <search className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'pending', label: 'Perlu Persetujuan', count: pendingTempatCount },
            { key: 'all', label: 'Semua Status', count: places.length },
            { key: 'approved', label: 'Disetujui', count: places.filter((p) => p.status === 'approved').length },
            { key: 'rejected', label: 'Ditolak', count: places.filter((p) => p.status === 'rejected').length },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={tempatFilter === item.key}
              onClick={() => setTempatFilter(item.key)}
              className={`min-h-11 px-3.5 py-2 rounded-full text-xs font-bold transition-colors flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                tempatFilter === item.key
                  ? 'bg-inverse-surface text-inverse-on-surface'
                  : 'bg-surface-card hover:bg-surface-container text-charcoal-subtle border border-border-hairline'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                  tempatFilter === item.key
                    ? 'bg-white/20 text-white'
                    : 'bg-surface-container text-on-surface'
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <label htmlFor={searchInputId} className="sr-only">
            Cari nama atau alamat tempat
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
            placeholder="Cari nama atau alamat tempat..."
            value={tempatSearch}
            onChange={(e) => setTempatSearch(e.target.value)}
            className="w-full min-h-11 pl-9 pr-3 py-2 rounded-xl bg-surface-card border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
      </search>

      {isLoading ? (
        <div className="py-20 text-center" aria-busy="true">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin" aria-hidden="true">
            progress_activity
          </span>
          <p className="text-xs font-semibold text-charcoal-subtle mt-2">
            Memuat antrean moderasi tempat...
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
          <h2 className="text-base font-bold text-on-surface">Gagal Memuat Antrean Tempat</h2>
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
      ) : filteredTempatPlaces.length === 0 ? (
        <div className="py-16 text-center bg-surface-card border border-dashed border-border-hairline rounded-3xl p-8">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">done_all</span>
          </div>
          <h2 className="text-base font-bold text-on-surface mb-1">
            Tidak Ada Tempat yang Sesuai
          </h2>
          <p className="text-xs text-charcoal-subtle max-w-sm mx-auto">
            {tempatFilter === 'pending'
              ? 'Semua antrean penambahan tempat baru telah selesai ditinjau.'
              : 'Tidak ditemukan tempat yang cocok dengan kriteria filter atau pencarian.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTempatPlaces.map((place) => {
            const isPending = place.status === 'pending';
            const isApproved = place.status === 'approved';
            const isRejected = place.status === 'rejected';
            const isCurrentActionLoading = actionLoadingId === place.id;

            return (
              <div
                key={place.id}
                className="bg-surface-card border border-border-hairline rounded-2xl p-4 sm:p-5 hover:border-outline-variant/60 transition-colors flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.02)]"
              >
                <div className="flex items-start gap-4 w-full lg:w-auto min-w-0">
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
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {getPlaceCategoryLabels(place).map((catLabel) => (
                        <span
                          key={catLabel}
                          className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide bg-surface-container text-primary"
                        >
                          {catLabel}
                        </span>
                      ))}

                      {isPending && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-600" aria-hidden="true" />
                          <span>Menunggu Verifikasi</span>
                        </span>
                      )}
                      {isApproved && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <span className="material-symbols-outlined text-[12px]" aria-hidden="true">check_circle</span>
                          <span>Disetujui (Tayang)</span>
                        </span>
                      )}
                      {isRejected && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                          <span className="material-symbols-outlined text-[12px]" aria-hidden="true">cancel</span>
                          <span>Ditolak</span>
                        </span>
                      )}

                      {place.is_partner && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-primary-container text-on-primary-fixed">
                          <span className="material-symbols-outlined text-[12px]" aria-hidden="true">verified</span>
                          <span>Official Partner</span>
                        </span>
                      )}
                    </div>

                    <h2 className="text-base font-extrabold text-on-surface truncate">
                      {place.name}
                    </h2>

                    <p className="text-xs text-charcoal-subtle flex items-center gap-1 mt-0.5 truncate">
                      <span className="material-symbols-outlined text-[14px] shrink-0 text-charcoal-subtle" aria-hidden="true">
                        location_on
                      </span>
                      <span className="truncate">{place.address}</span>
                    </p>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-2 text-[11px] text-charcoal-subtle">
                      <span className="font-semibold text-on-surface">{place.price || '-'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{place.openStatus || '-'}</span>
                      {(place.addedByName || place.addedByEmail) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">
                            Pengaju: {place.addedByName || place.addedByEmail}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end lg:self-center shrink-0 w-full lg:w-auto pt-3 lg:pt-0 border-t lg:border-t-0 border-border-hairline justify-end">
                  <button
                    type="button"
                    onClick={() => onPreviewPlace(place)}
                    className="min-h-11 px-3.5 py-2 rounded-xl border border-border-hairline hover:bg-surface-container text-xs font-bold text-on-surface transition-colors flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                      map
                    </span>
                    <span>Audit &amp; Peta</span>
                  </button>

                  {isPending && (
                    <>
                      <button
                        type="button"
                        disabled={isCurrentActionLoading}
                        onClick={() => onRequestModeratePlace(place, 'rejected')}
                        className="min-h-11 px-3.5 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
                        <span>Tolak</span>
                      </button>

                      <button
                        type="button"
                        disabled={isCurrentActionLoading}
                        onClick={() => onRequestModeratePlace(place, 'approved')}
                        className="min-h-11 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50 flex items-center gap-1.5"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">check</span>
                        <span>Setujui</span>
                      </button>
                    </>
                  )}

                  {isApproved && (
                    <button
                      type="button"
                      disabled={isCurrentActionLoading}
                      onClick={() => onRequestModeratePlace(place, 'rejected')}
                      className="min-h-11 px-3.5 py-2 rounded-xl border border-border-hairline hover:bg-rose-50 hover:text-rose-800 hover:border-rose-300 text-xs font-semibold text-charcoal-subtle transition-colors disabled:opacity-50 flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">block</span>
                      <span>Tarik / Tolak</span>
                    </button>
                  )}

                  {isRejected && (
                    <button
                      type="button"
                      disabled={isCurrentActionLoading}
                      onClick={() => onRequestModeratePlace(place, 'approved')}
                      className="min-h-11 px-3.5 py-2 rounded-xl bg-surface-container hover:bg-emerald-700 hover:text-white text-xs font-bold text-on-surface transition-colors disabled:opacity-50 flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">restore</span>
                      <span>Pulihkan &amp; Setujui</span>
                    </button>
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

