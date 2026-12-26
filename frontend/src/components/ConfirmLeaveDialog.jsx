import React, { useEffect, useId, useRef } from 'react';

export default function ConfirmLeaveDialog({
  dialogState,
  onStay,
  onLeave,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (dialogState) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [dialogState]);

  const isEditMode = dialogState?.mode === 'edit';

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(e) => {
        e.preventDefault();
        onStay?.();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onStay?.();
        }
      }}
      className="pnongki-popup-dialog m-auto max-w-md w-[calc(100%-2rem)] rounded-3xl bg-surface-card border border-border-hairline shadow-2xl text-on-surface p-0 overflow-hidden"
    >
      {dialogState && (
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  warning
                </span>
              </div>
              <h2
                id={titleId}
                className="text-base sm:text-lg font-extrabold text-on-surface leading-snug pt-1"
              >
                {isEditMode
                  ? 'Keluar dari halaman edit tempat?'
                  : 'Keluar dari halaman tambah tempat?'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onStay}
              aria-label="Tutup dialog dan tetap di halaman"
              className="min-w-11 min-h-11 -mr-2 -mt-2 rounded-xl hover:bg-surface-container text-charcoal-subtle hover:text-on-surface flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <p id={descId} className="text-xs sm:text-sm text-charcoal-subtle leading-relaxed">
            {isEditMode
              ? 'Perubahan yang sudah Anda buat belum disimpan dan akan hilang jika meninggalkan halaman ini.'
              : 'Data tempat yang sudah Anda isi akan hilang jika meninggalkan halaman ini sebelum dikirim.'}
          </p>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2">
            <button
              type="button"
              autoFocus
              onClick={onStay}
              className="min-h-11 px-4 py-2 rounded-xl border border-border-hairline bg-surface-card hover:bg-surface-container text-xs font-bold text-on-surface transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Tetap di Halaman
            </button>
            <button
              type="button"
              onClick={onLeave}
              className="min-h-11 px-5 py-2 rounded-xl bg-error hover:bg-red-800 text-white text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {isEditMode ? 'Keluar & Buang Perubahan' : 'Keluar & Buang Data'}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
