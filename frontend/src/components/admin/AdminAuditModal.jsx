import React, { useEffect, useId, useRef, useState } from 'react';
import EmbeddedMapViewer from '../map/EmbeddedMapViewer';
import { buildGoogleMapsDirectionsUrl, hasValidCoordinates } from '../map/mapPins';
import { getPlaceCategoryLabels } from '../tambah-tempat/tambahTempatData';

const FALLBACK_PLACE_IMG =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80';

export default function AdminAuditModal({
  previewPlace,
  onClose,
  onSelectPlace,
  onUpdatePlaceStatus,
  actionLoadingId = null,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const noteInputId = useId();
  const [moderationNote, setModerationNote] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (previewPlace) {
      setModerationNote('');
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [previewPlace]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    let pressedOutside = false;
    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        onClose();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  const hasCoords = hasValidCoordinates(previewPlace);
  const latFormatted = hasCoords ? Number(previewPlace.latitude).toFixed(6) : '-';
  const lngFormatted = hasCoords ? Number(previewPlace.longitude).toFixed(6) : '-';
  const mapsUrl = hasCoords
    ? buildGoogleMapsDirectionsUrl({
        latitude: previewPlace.latitude,
        longitude: previewPlace.longitude,
      })
    : null;
  const isActionBusy = Boolean(previewPlace && actionLoadingId === previewPlace.id);

  const handleDecision = async (nextStatus) => {
    if (!previewPlace || !onUpdatePlaceStatus) return;
    await onUpdatePlaceStatus(previewPlace.id, nextStatus, moderationNote.trim());
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={() => onClose?.()}
      className="pnongki-popup-dialog m-auto max-w-2xl w-[calc(100%-2rem)] max-h-[90dvh] rounded-3xl bg-surface-card border border-border-hairline shadow-2xl text-on-surface overflow-hidden"
    >
      {previewPlace && (
        <div className="flex flex-col max-h-[90dvh]">
          <div className="px-5 sm:px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-3 bg-surface-card shrink-0">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                {getPlaceCategoryLabels(previewPlace).map((catLabel) => (
                  <span
                    key={catLabel}
                    className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide bg-surface-container text-primary"
                  >
                    {catLabel}
                  </span>
                ))}
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                    previewPlace.status === 'approved'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : previewPlace.status === 'rejected'
                      ? 'bg-rose-50 text-rose-800 border border-rose-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  Status: {previewPlace.status}
                </span>
                {previewPlace.is_partner && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-primary-container text-on-primary-fixed">
                    Mitra Resmi
                  </span>
                )}
              </div>
              <h1 id={titleId} className="text-lg sm:text-xl font-extrabold text-on-surface truncate">
                {previewPlace.name}
              </h1>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal audit tempat"
              className="min-w-11 min-h-11 rounded-xl bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-on-surface shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div className="p-5 sm:p-6 overflow-y-auto space-y-5 custom-scrollbar">
            <img
              src={previewPlace.cover_image_url || previewPlace.imageUrl || FALLBACK_PLACE_IMG}
              alt={`Foto utama ${previewPlace.name}`}
              width={800}
              height={400}
              loading="lazy"
              decoding="async"
              className="w-full h-44 sm:h-52 rounded-2xl object-cover border border-border-hairline bg-surface-container"
              onError={(e) => {
                e.currentTarget.src = FALLBACK_PLACE_IMG;
              }}
            />

            <div>
              <p className="text-xs sm:text-sm text-charcoal-subtle flex items-start gap-1.5 leading-snug">
                <span className="material-symbols-outlined text-[17px] text-primary shrink-0 mt-0.5" aria-hidden="true">
                  location_on
                </span>
                <span>{previewPlace.address}</span>
              </p>
              {(previewPlace.addedByName || previewPlace.addedByEmail) && (
                <p className="text-xs text-charcoal-subtle mt-2">
                  Pengaju:{' '}
                  <strong className="text-on-surface">
                    {previewPlace.addedByName || previewPlace.addedByEmail}
                  </strong>
                  {previewPlace.addedByName && previewPlace.addedByEmail
                    ? ` (${previewPlace.addedByEmail})`
                    : ''}
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                    map
                  </span>
                  <span>Verifikasi Titik Lokasi Peta</span>
                </h2>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-charcoal-subtle tabular-nums">
                  <span>
                    Koordinat: {latFormatted}, {lngFormatted}
                  </span>
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline hover:text-on-primary-fixed-variant"
                    >
                      Cek Google Maps
                    </a>
                  )}
                </div>
              </div>

              <EmbeddedMapViewer
                place={previewPlace}
                heightClass="h-56 sm:h-64"
                showUserToggle={false}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 bg-surface-container-low rounded-2xl border border-border-hairline text-xs">
              <div>
                <span className="text-charcoal-subtle text-[11px] block">Rentang Harga</span>
                <strong className="text-on-surface">{previewPlace.price || '-'}</strong>
              </div>
              <div>
                <span className="text-charcoal-subtle text-[11px] block">Jam Buka</span>
                <strong className="text-on-surface">{previewPlace.openStatus || '-'}</strong>
              </div>
              <div>
                <span className="text-charcoal-subtle text-[11px] block">Kota</span>
                <strong className="text-on-surface">{previewPlace.city || 'Bandung'}</strong>
              </div>
              <div>
                <span className="text-charcoal-subtle text-[11px] block">Rating Komunitas</span>
                <strong className="text-on-surface tabular-nums">
                  {Number(previewPlace.rating) > 0 ? Number(previewPlace.rating).toFixed(1) : 'Belum ada'} ({previewPlace.reviewCount || 0})
                </strong>
              </div>
            </div>

            {(previewPlace.facilities || []).length > 0 && (
              <div>
                <span className="text-xs font-bold text-on-surface block mb-2">Fasilitas Terdaftar:</span>
                <div className="flex flex-wrap gap-1.5">
                  {previewPlace.facilities.map((fac, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-surface text-charcoal-subtle text-[11px] font-medium border border-border-hairline"
                    >
                      {fac}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {previewPlace.latestClaim && (
              <div className="p-3.5 rounded-2xl bg-surface-container-low border border-border-hairline text-xs space-y-1">
                <span className="font-extrabold text-on-surface block">
                  Informasi Klaim Bisnis Terbaru
                </span>
                <p className="text-charcoal-subtle">
                  PIC: <strong className="text-on-surface">{previewPlace.latestClaim.contactPerson}</strong> · WA:{' '}
                  <strong className="text-on-surface">{previewPlace.latestClaim.whatsappNumber}</strong>
                </p>
                {previewPlace.latestClaim.adminNotes && (
                  <p className="text-[11px] text-charcoal-subtle break-words">
                    {previewPlace.latestClaim.adminNotes}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor={noteInputId}
                className="block text-xs font-bold text-on-surface mb-1.5"
              >
                Catatan Moderasi untuk Pengaju (Opsional saat disetujui, disarankan saat menolak)
              </label>
              <textarea
                id={noteInputId}
                rows={3}
                maxLength={500}
                value={moderationNote}
                onChange={(e) => setModerationNote(e.target.value)}
                placeholder="Tulis alasan atau catatan perbaikan (misal: pin lokasi peta akurat / mohon perbaiki alamat jalan)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <p className="text-[11px] text-charcoal-subtle mt-1">
                Catatan ini akan dikirimkan ke notifikasi akun pengaju tempat.
              </p>
            </div>
          </div>

          <div className="px-5 sm:px-6 py-4 border-t border-border-hairline bg-surface-card flex flex-wrap items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onSelectPlace?.(previewPlace);
              }}
              className="min-h-11 px-4 py-2 rounded-xl border border-border-hairline hover:bg-surface-container text-xs font-bold text-on-surface transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Buka Halaman Detail
            </button>

            <div className="flex flex-wrap items-center gap-2 ml-auto">
              {previewPlace.status !== 'rejected' && (
                <button
                  type="button"
                  disabled={isActionBusy}
                  onClick={() => handleDecision('rejected')}
                  className="min-h-11 px-4 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {previewPlace.status === 'approved' ? 'Tarik & Tolak' : 'Tolak Tempat'}
                </button>
              )}

              {previewPlace.status !== 'approved' && (
                <button
                  type="button"
                  disabled={isActionBusy}
                  onClick={() => handleDecision('approved')}
                  className="min-h-11 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {previewPlace.status === 'rejected' ? 'Pulihkan & Setujui' : 'Setujui Tempat'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
