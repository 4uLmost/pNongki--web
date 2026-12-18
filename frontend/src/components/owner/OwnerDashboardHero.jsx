import React, { useId } from 'react';

export default function OwnerDashboardHero({
  onNavigate,
  onSelectPlace,
  currentPlace,
  partnerPlaces = [],
  activePlaceId,
  setActivePlaceId,
}) {
  const selectPlaceId = useId();
  const isApprovedPartner =
    Boolean(currentPlace?.is_partner) &&
    currentPlace?.partnership_status === 'approved';
  const coverSrc =
    currentPlace?.imageUrl ||
    currentPlace?.cover_image_url ||
    'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80';

  return (
    <div className="flex flex-col gap-4">
      {(partnerPlaces.length > 1 || currentPlace) && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          {partnerPlaces.length > 1 ? (
            <div className="flex flex-col gap-1.5 w-full sm:w-auto sm:min-w-[260px]">
              <label htmlFor={selectPlaceId} className="text-xs font-bold text-charcoal-subtle">
                Pilih Tempat Kelolaan
              </label>
              <select
                id={selectPlaceId}
                value={activePlaceId || ''}
                onChange={(e) => setActivePlaceId(e.target.value)}
                className="min-h-[44px] w-full px-3.5 py-2 rounded-xl bg-surface-card border border-border-hairline text-xs font-bold text-on-surface focus:outline-none focus:border-on-surface"
              >
                {partnerPlaces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div />
          )}

          {currentPlace && (
            <button
              type="button"
              onClick={() => {
                if (onSelectPlace) onSelectPlace(currentPlace);
                if (onNavigate) onNavigate('detail');
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">visibility</span>
              <span>Lihat Halaman Publik</span>
            </button>
          )}
        </div>
      )}

      <section className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 md:p-7 border border-border-hairline flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
        <img
          src={coverSrc}
          alt={currentPlace?.name ? `Foto sampul ${currentPlace.name}` : 'Foto tempat usaha'}
          width={88}
          height={88}
          loading="lazy"
          decoding="async"
          className="w-20 h-20 sm:w-[88px] sm:h-[88px] rounded-2xl object-cover shrink-0 border border-border-hairline bg-surface-container"
        />

        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border ${
                isApprovedPartner
                  ? 'bg-primary-container text-on-primary-fixed border-primary/25'
                  : 'bg-amber-50 text-amber-900 border-amber-300'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {isApprovedPartner ? 'verified' : 'schedule'}
              </span>
              <span>
                {isApprovedPartner ? 'Mitra Resmi Aktif' : 'Menunggu Verifikasi Kemitraan'}
              </span>
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-on-surface tracking-tight mt-2 break-words">
            {currentPlace?.name || 'Tempat Kelolaan'}
          </h1>

          <p className="text-xs sm:text-sm text-charcoal-subtle mt-1 flex items-start gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-primary shrink-0 mt-0.5" aria-hidden="true">
              location_on
            </span>
            <span className="break-words">
              {currentPlace?.address || '-'}
              {currentPlace?.city ? `, ${currentPlace.city}` : ''}
            </span>
          </p>
        </div>
      </section>
    </div>
  );
}
