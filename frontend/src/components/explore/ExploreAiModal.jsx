import React, { useEffect, useRef, useState } from 'react';

const QUICK_AI_PROMPTS = [
  'Kafe tenang buat nugas dengan WiFi kencang dan banyak colokan dekat Dago',
  'Tempat nongkrong sore outdoor yang ramah kantong mahasiswa',
  'Spot olahraga atau fasilitas publik yang masih buka sampai malam',
  'Kafe buka 24 jam di Bandung atau Malang untuk kerja kelompok',
];

function AiModalBody({ isDesktop, onRequestClose }) {
  const textareaRef = useRef(null);
  const [prompt, setPrompt] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  // TODO(ticket-06): Sambungkan submit prompt ke POST /api/ai/recommend (Gemini AI).
  const handleSubmit = (event) => {
    event.preventDefault();
    if (!prompt.trim()) return;
    setHasSubmitted(true);
  };

  return (
    <div
      className={
        isDesktop
          ? 'mt-4 w-[min(42rem,calc(100%-2rem))] mx-auto rounded-3xl bg-surface-card border border-border-hairline shadow-2xl overflow-hidden flex flex-col max-h-[min(80dvh,660px)] text-on-surface'
          : 'w-full h-full bg-surface-card flex flex-col text-on-surface'
      }
    >
      <div className="px-4 py-3 border-b border-border-hairline flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {!isDesktop && (
            <button
              type="button"
              onClick={onRequestClose}
              aria-label="Kembali ke Explore"
              className="min-w-11 min-h-11 -ml-2 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
          )}
          <div className="w-8 h-8 rounded-xl bg-inverse-surface text-primary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              assistant
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-on-surface truncate">Tanya AI Spot</h2>
            <p className="text-[11px] text-charcoal-subtle truncate">
              Pencarian rekomendasi tempat berbasis preferensi alami
            </p>
          </div>
        </div>

        {isDesktop && (
          <button
            type="button"
            onClick={onRequestClose}
            aria-label="Tutup Tanya AI"
            className="min-w-10 min-h-10 rounded-full flex items-center justify-center text-charcoal-subtle hover:text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar p-4 sm:p-5 flex flex-col gap-4">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label
            htmlFor="explore-ai-prompt-input"
            className="text-xs font-extrabold text-on-surface"
          >
            Ceritakan tempat seperti apa yang sedang kamu cari
          </label>
          <textarea
            id="explore-ai-prompt-input"
            ref={textareaRef}
            rows={3}
            maxLength={300}
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              if (hasSubmitted) setHasSubmitted(false);
            }}
            placeholder="Contoh: Kafe sejuk di Bandung dengan colokan tiap meja dan harga kopi di bawah 35 ribu..."
            className="w-full rounded-2xl border border-border-hairline bg-surface p-3.5 text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:bg-surface-card transition-colors resize-none"
          />

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-charcoal-subtle font-mono">
              {prompt.length}/300
            </span>
            <button
              type="submit"
              disabled={!prompt.trim()}
              className="min-h-11 px-5 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-extrabold inline-flex items-center gap-2 transition-colors disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span
                className="material-symbols-outlined text-[17px] text-primary-container"
                aria-hidden="true"
              >
                assistant
              </span>
              <span>Cari dengan AI</span>
            </button>
          </div>
        </form>

        <div className="pt-2 border-t border-border-hairline flex flex-col gap-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
            Contoh Pertanyaan Cepat
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_AI_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setPrompt(sample);
                  setHasSubmitted(false);
                  textareaRef.current?.focus();
                }}
                className="min-h-10 px-3 py-2 rounded-xl border border-border-hairline bg-surface hover:bg-surface-container text-left text-xs font-medium text-on-surface transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        <div
          role="status"
          className={`rounded-2xl border p-4 flex items-start gap-3 ${
            hasSubmitted
              ? 'border-primary/40 bg-primary-container/25'
              : 'border-border-hairline bg-surface'
          }`}
        >
          <span
            className="material-symbols-outlined text-[20px] text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          >
            construction
          </span>
          <div className="min-w-0">
            <span className="inline-block px-2 py-0.5 rounded-md bg-primary-container text-on-primary-fixed text-[10px] font-extrabold uppercase tracking-wider">
              Fitur dalam pengembangan
            </span>
            <p className="text-xs font-bold text-on-surface mt-1.5">
              {hasSubmitted
                ? 'Permintaan AI belum dapat diproses karena fitur rekomendasi Gemini AI masih dalam pengembangan.'
                : 'Mesin rekomendasi Gemini AI sedang disiapkan dan akan terhubung penuh dengan hasil Explore serta peta interaktif.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ExploreAiModal({ isOpen, onClose, isDesktop = true }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      dialogRef.current?.close();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Tanya AI rekomendasi tempat"
      closedby="any"
      onClose={onClose}
      onClick={handleBackdropClick}
      className={isDesktop ? 'pnongki-popup-dialog' : 'pnongki-fullscreen-dialog'}
    >
      {isOpen && (
        <AiModalBody
          isDesktop={isDesktop}
          onRequestClose={() => dialogRef.current?.close()}
        />
      )}
    </dialog>
  );
}
