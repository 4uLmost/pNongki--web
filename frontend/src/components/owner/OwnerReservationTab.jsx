import React, { useEffect, useId, useRef, useState } from 'react';

const STATUS_FILTER_OPTIONS = [
  { id: 'ALL', label: 'Semua Status' },
  { id: 'CONFIRMED', label: 'Menunggu Hadir' },
  { id: 'COMPLETED', label: 'Selesai' },
  { id: 'CANCELLED', label: 'Dibatalkan' },
];

const STATUS_BADGE_MAP = {
  CONFIRMED: {
    label: 'Menunggu Hadir',
    icon: 'schedule',
    classes: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  COMPLETED: {
    label: 'Selesai',
    icon: 'check_circle',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  CANCELLED: {
    label: 'Dibatalkan',
    icon: 'cancel',
    classes: 'bg-red-50 text-red-800 border-red-200',
  },
};

export default function OwnerReservationTab({
  currentPlace,
  reservations = [],
  isLoadingReservations = false,
  reservationsError = null,
  statusFilter = 'ALL',
  dateFilter = '',
  onChangeStatusFilter,
  onChangeDateFilter,
  onResetFilters,
  updatingReservationId = null,
  loadOwnerReservations,
  handleUpdateReservationStatus,
}) {
  const headingId = useId();
  const dateInputId = useId();
  const cancelDialogRef = useRef(null);
  const [confirmCancelTarget, setConfirmCancelTarget] = useState(null);

  const hasActiveFilter = statusFilter !== 'ALL' || Boolean(dateFilter);

  useEffect(() => {
    const dialog = cancelDialogRef.current;
    if (!dialog) return;
    if (confirmCancelTarget) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [confirmCancelTarget]);

  const handleConfirmCancelDialog = async () => {
    if (!confirmCancelTarget) return;
    const targetId = confirmCancelTarget.id;
    setConfirmCancelTarget(null);
    await handleUpdateReservationStatus(targetId, 'CANCELLED');
  };

  return (
    <div className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 id={headingId} className="font-bold text-base sm:text-lg text-on-surface">
            Daftar Reservasi Meja Mahasiswa
          </h2>
          <p className="text-xs text-charcoal-subtle mt-0.5">
            Kelola status reservasi meja untuk {currentPlace?.name || 'tempat Anda'} secara permanen.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="px-3 py-1.5 rounded-xl bg-surface-container-low text-on-surface border border-border-hairline text-xs font-bold tabular-nums">
            {reservations.length} Reservasi
          </span>
          <button
            type="button"
            onClick={loadOwnerReservations}
            disabled={isLoadingReservations}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-border-hairline bg-surface-card hover:border-on-surface text-xs font-bold text-on-surface inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>

      <search
        aria-label="Filter reservasi meja"
        className="p-3.5 rounded-2xl bg-surface-container-low border border-border-hairline flex flex-col md:flex-row md:items-end justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter status reservasi">
          {STATUS_FILTER_OPTIONS.map((opt) => {
            const isActive = statusFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onChangeStatusFilter && onChangeStatusFilter(opt.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isActive
                    ? 'bg-inverse-surface text-inverse-on-surface border-inverse-surface'
                    : 'bg-surface-card text-on-surface border-border-hairline hover:border-on-surface'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-end gap-2">
          <div className="flex flex-col gap-1 flex-1 sm:flex-initial">
            <label htmlFor={dateInputId} className="text-[11px] font-bold text-charcoal-subtle">
              Filter Tanggal
            </label>
            <input
              id={dateInputId}
              type="date"
              value={dateFilter}
              onChange={(e) => onChangeDateFilter && onChangeDateFilter(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-surface-card border border-border-hairline text-xs font-semibold text-on-surface focus:outline-none focus:border-on-surface"
            />
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-border-hairline bg-surface-card hover:border-on-surface text-xs font-bold text-on-surface transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Reset Filter
            </button>
          )}
        </div>
      </search>

      {isLoadingReservations ? (
        <div className="py-14 text-center" role="status" aria-live="polite">
          <span
            className="material-symbols-outlined text-[32px] text-primary animate-spin"
            aria-hidden="true"
          >
            progress_activity
          </span>
          <p className="text-xs font-semibold text-charcoal-subtle mt-2">
            Memuat data reservasi meja...
          </p>
        </div>
      ) : reservationsError ? (
        <div
          role="alert"
          className="py-10 px-6 text-center bg-surface-container-low border border-dashed border-error/40 rounded-2xl flex flex-col items-center gap-3"
        >
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-error flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">error</span>
          </div>
          <h3 className="font-bold text-sm text-on-surface">Gagal Memuat Reservasi</h3>
          <p className="text-xs text-charcoal-subtle max-w-md">{reservationsError}</p>
          <button
            type="button"
            onClick={loadOwnerReservations}
            className="min-h-[44px] mt-1 px-4 py-2 rounded-xl bg-primary-container text-on-primary-fixed hover:bg-accent-hover font-bold text-xs inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
            <span>Coba Lagi</span>
          </button>
        </div>
      ) : reservations.length === 0 ? (
        <div className="py-12 px-6 text-center border border-dashed border-border-hairline rounded-2xl bg-surface-container-low flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-[32px] text-charcoal-subtle" aria-hidden="true">
            event_busy
          </span>
          <p className="text-xs font-bold text-on-surface">
            {hasActiveFilter
              ? 'Tidak ada reservasi yang cocok dengan filter.'
              : 'Belum ada reservasi meja masuk.'}
          </p>
          <p className="text-[11px] text-charcoal-subtle max-w-sm">
            {hasActiveFilter
              ? 'Ubah filter status atau tanggal, atau reset filter untuk melihat seluruh data.'
              : 'Reservasi yang dibuat mahasiswa di halaman detail tempat akan tercatat di sini.'}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-[44px] mt-2 px-4 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface text-xs font-bold transition-colors"
            >
              Tampilkan Semua Reservasi
            </button>
          )}
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={headingId}
          className="owner-table-wrapper rounded-2xl border border-border-hairline bg-surface-card"
        >
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-surface-container-low border-b border-border-hairline text-charcoal-subtle uppercase text-[11px] tracking-wide font-bold">
                <th scope="col" className="py-3.5 px-4">Tamu &amp; Kontak</th>
                <th scope="col" className="py-3.5 px-4">Jadwal &amp; Tamu</th>
                <th scope="col" className="py-3.5 px-4">Kebutuhan Meja</th>
                <th scope="col" className="py-3.5 px-4">Status</th>
                <th scope="col" className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline">
              {reservations.map((res) => {
                const statusKey = String(res.status || 'CONFIRMED').toUpperCase();
                const badge = STATUS_BADGE_MAP[statusKey] || STATUS_BADGE_MAP.CONFIRMED;
                const isUpdating = updatingReservationId === res.id;
                const phoneClean = String(res.phone || '').replace(/\D/g, '');
                const waNumber = phoneClean.startsWith('0')
                  ? `62${phoneClean.slice(1)}`
                  : phoneClean;

                return (
                  <tr key={res.id} className="hover:bg-surface-container-low/60 transition-colors">
                    <td data-label="Tamu & Kontak" className="py-4 px-4 align-middle">
                      <span className="font-bold text-on-surface block text-sm">
                        {res.guestName}
                      </span>
                      <span className="text-[11px] text-charcoal-subtle block">
                        {res.campus || 'Mahasiswa'} {res.bookingCode ? `(${res.bookingCode})` : ''}
                      </span>
                      {waNumber ? (
                        <a
                          href={`https://wa.me/${waNumber}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] text-primary font-bold hover:underline inline-flex items-center gap-1 mt-1"
                        >
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">call</span>
                          <span>{res.phone}</span>
                        </a>
                      ) : (
                        <span className="text-[11px] text-charcoal-subtle block mt-1">
                          Tanpa nomor kontak
                        </span>
                      )}
                    </td>

                    <td data-label="Jadwal & Tamu" className="py-4 px-4 align-middle tabular-nums">
                      <span className="font-bold text-on-surface block">
                        {res.reservationDate || res.date}
                      </span>
                      <span className="text-charcoal-subtle block">
                        Pukul {res.reservationTime || res.time} WIB
                      </span>
                      <span className="text-[11px] text-on-surface font-semibold inline-flex items-center gap-1 mt-1">
                        <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">
                          group
                        </span>
                        <span>{res.guestsCount} Orang</span>
                      </span>
                    </td>

                    <td data-label="Kebutuhan Meja" className="py-4 px-4 align-middle max-w-[240px]">
                      <span className="text-charcoal-subtle leading-relaxed break-words">
                        {res.needs || 'Tanpa catatan khusus'}
                      </span>
                    </td>

                    <td data-label="Status" className="py-4 px-4 align-middle">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${badge.classes}`}
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          {badge.icon}
                        </span>
                        <span>{badge.label}</span>
                      </span>
                    </td>

                    <td data-label="Aksi" className="py-4 px-4 align-middle text-right">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {statusKey === 'CONFIRMED' ? (
                          <>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleUpdateReservationStatus(res.id, 'COMPLETED')}
                              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface font-bold text-xs inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                                check
                              </span>
                              <span>{isUpdating ? 'Menyimpan...' : 'Tandai Selesai'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => setConfirmCancelTarget(res)}
                              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-surface-card hover:bg-red-50 text-on-surface hover:text-red-800 border border-border-hairline hover:border-red-300 text-xs font-bold transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                            >
                              Batalkan
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleUpdateReservationStatus(res.id, 'CONFIRMED')}
                            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-border-hairline bg-surface-card hover:border-on-surface text-on-surface text-xs font-bold transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          >
                            {isUpdating ? 'Menyimpan...' : 'Pulihkan Menunggu'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <dialog
        ref={cancelDialogRef}
        closedby="any"
        aria-labelledby="cancel-reservation-title"
        onClick={(e) => {
          if (e.target === cancelDialogRef.current) {
            setConfirmCancelTarget(null);
          }
        }}
        onClose={() => setConfirmCancelTarget(null)}
        className="pnongki-popup-dialog m-auto max-w-md w-[calc(100%-2rem)] p-0 overflow-hidden rounded-3xl"
      >
        <div className="bg-surface-card rounded-3xl p-6 border border-border-hairline shadow-2xl flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <h1 id="cancel-reservation-title" className="text-base font-extrabold text-on-surface">
              Batalkan Reservasi Meja?
            </h1>
            <button
              type="button"
              aria-label="Tutup dialog konfirmasi"
              onClick={() => setConfirmCancelTarget(null)}
              className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 rounded-full text-charcoal-subtle hover:text-on-surface hover:bg-surface-container flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
            </button>
          </div>
          <p className="text-xs text-charcoal-subtle leading-relaxed">
            Reservasi atas nama{' '}
            <strong className="text-on-surface">
              {confirmCancelTarget?.guestName || 'tamu ini'}
            </strong>{' '}
            pada{' '}
            <strong className="text-on-surface">
              {confirmCancelTarget?.reservationDate || confirmCancelTarget?.date}
            </strong>{' '}
            akan diubah statusnya menjadi Dibatalkan di database.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              autoFocus
              onClick={() => setConfirmCancelTarget(null)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-border-hairline bg-surface-card hover:border-on-surface text-xs font-bold text-on-surface"
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={handleConfirmCancelDialog}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-error text-white hover:brightness-95 text-xs font-bold"
            >
              Ya, Batalkan Reservasi
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
