import React, { useEffect, useId, useRef, useState } from 'react';

export default function AdminActionDialog({
  dialogState,
  onClose,
  onConfirm,
  isBusy = false,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const noteId = useId();
  const [note, setNote] = useState('');
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (dialogState) {
      setNote(dialogState.defaultNote || '');
      setErrorText('');
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [dialogState]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!dialogState) return;
    if (dialogState.requireNote && !note.trim()) {
      setErrorText(dialogState.requireNoteMessage || 'Catatan wajib diisi.');
      return;
    }
    await onConfirm(note.trim());
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!isBusy) onClose?.();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !isBusy) {
          onClose?.();
        }
      }}
      onClose={() => onClose?.()}
      className="pnongki-popup-dialog m-auto max-w-md w-[calc(100%-2rem)] rounded-3xl bg-surface-card border border-border-hairline shadow-2xl text-on-surface p-0 overflow-hidden"
    >
      {dialogState && (
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h2 id={titleId} className="text-base sm:text-lg font-extrabold text-on-surface leading-snug">
              {dialogState.title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              aria-label="Tutup dialog konfirmasi"
              className="min-w-11 min-h-11 -mr-2 -mt-2 rounded-xl hover:bg-surface-container text-charcoal-subtle hover:text-on-surface flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <p className="text-xs sm:text-sm text-charcoal-subtle leading-relaxed">
            {dialogState.description}
          </p>

          {dialogState.showNoteInput && (
            <div>
              <label htmlFor={noteId} className="block text-xs font-bold text-on-surface mb-1.5">
                {dialogState.noteLabel || 'Catatan Admin'}
                {dialogState.requireNote && (
                  <span className="text-error ml-0.5" aria-hidden="true">
                    *
                  </span>
                )}
              </label>
              <textarea
                id={noteId}
                rows={3}
                maxLength={500}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  if (errorText) setErrorText('');
                }}
                placeholder={dialogState.notePlaceholder || 'Tuliskan catatan singkat untuk pengguna...'}
                aria-invalid={errorText ? 'true' : undefined}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
              {errorText && (
                <p role="alert" className="text-xs font-semibold text-error mt-1">
                  {errorText}
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              autoFocus
              disabled={isBusy}
              onClick={onClose}
              className="min-h-11 px-4 py-2 rounded-xl border border-border-hairline bg-surface-card hover:bg-surface-container text-xs font-bold text-on-surface transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className={`min-h-11 px-5 py-2 rounded-xl text-xs font-bold transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                dialogState.tone === 'danger'
                  ? 'bg-error hover:bg-red-800 text-white'
                  : dialogState.tone === 'success'
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  : 'bg-inverse-surface hover:bg-black text-inverse-on-surface'
              }`}
            >
              {isBusy ? 'Memproses...' : dialogState.confirmLabel || 'Konfirmasi'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
