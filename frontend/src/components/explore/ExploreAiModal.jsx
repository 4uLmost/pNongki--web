import React, { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';

const QUICK_AI_PROMPTS = [
  'Kafe tenang buat nugas dengan WiFi kencang dan banyak colokan dekat Dago',
  'Tempat nongkrong sore outdoor yang ramah kantong mahasiswa',
  'Spot olahraga atau fasilitas publik yang masih buka sampai malam',
  'Kafe buka 24 jam di Bandung atau Malang untuk kerja kelompok',
];

const FALLBACK_AI_IMAGE =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80';

function AiModalBody({
  isDesktop,
  userLocation,
  initialResult,
  onResultReady,
  onSelectPlace,
  onShowOnMap,
  onRequestClose,
}) {
  const textareaRef = useRef(null);
  const abortRef = useRef(null);
  const [prompt, setPrompt] = useState(initialResult?.prompt || '');
  const [result, setResult] = useState(initialResult || null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
    return () => {
      cancelAnimationFrame(rafId);
      abortRef.current?.abort();
    };
  }, []);

  const runAiRecommendation = async (rawPrompt) => {
    const cleanPrompt = String(rawPrompt || '').trim();
    if (cleanPrompt.length < 5) {
      setErrorMsg('Tuliskan minimal 5 karakter agar AI memahami preferensi spot Anda.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorMsg('');

    try {
      const nextResult = await api.recommendPlacesWithAi({
        prompt: cleanPrompt,
        latitude: userLocation?.latitude,
        longitude: userLocation?.longitude,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        setResult(nextResult);
        onResultReady?.(nextResult);
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      setErrorMsg(
        err.message || 'Gagal memproses rekomendasi AI. Silakan coba beberapa saat lagi.',
      );
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    runAiRecommendation(prompt);
  };

  return (
    <div
      className={
        isDesktop
          ? 'mt-4 w-[min(46rem,calc(100%-2rem))] mx-auto rounded-3xl bg-surface-card border border-border-hairline shadow-2xl overflow-hidden flex flex-col max-h-[min(86dvh,740px)] text-on-surface'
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
            <h2 className="text-sm font-extrabold text-on-surface truncate">
              Tanya AI Cariin Spot
            </h2>
            <p className="text-[11px] text-charcoal-subtle truncate">
              Acuan lokasi: {userLocation?.label || 'Kampus ITB & Dago, Bandung'}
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
        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
          <label
            htmlFor="explore-ai-prompt-input"
            className="text-xs font-extrabold text-on-surface"
          >
            Ceritakan tempat seperti apa yang sedang kamu cari
          </label>
          <textarea
            id="explore-ai-prompt-input"
            ref={textareaRef}
            rows={2}
            maxLength={300}
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Contoh: Kafe sejuk di Bandung dengan colokan tiap meja dan harga di bawah 35 ribu..."
            className="w-full rounded-2xl border border-border-hairline bg-surface p-3 text-sm text-on-surface placeholder:text-charcoal-subtle focus:outline-none focus:border-primary focus:bg-surface-card transition-colors resize-none"
          />

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-charcoal-subtle font-mono">
              {prompt.length}/300
            </span>
            <button
              type="submit"
              disabled={isLoading || prompt.trim().length < 5}
              className="min-h-11 px-5 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-extrabold inline-flex items-center gap-2 transition-colors disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span
                className={`material-symbols-outlined text-[17px] text-primary-container ${
                  isLoading ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              >
                {isLoading ? 'progress_activity' : 'assistant'}
              </span>
              <span>{isLoading ? 'Menganalisis Spot...' : 'Cari dengan AI'}</span>
            </button>
          </div>
        </form>

        <div className="pt-2 border-t border-border-hairline flex flex-col gap-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-charcoal-subtle">
            Contoh Pertanyaan Cepat
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_AI_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setPrompt(sample);
                  runAiRecommendation(sample);
                }}
                disabled={isLoading}
                className="min-h-9 px-3 py-1.5 rounded-xl border border-border-hairline bg-surface hover:bg-surface-container text-left text-xs font-medium text-on-surface transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl border border-error/30 bg-error/10 p-3.5 flex items-start gap-2.5 text-xs font-semibold text-error"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              error
            </span>
            <span>{errorMsg}</span>
          </div>
        )}

        {isLoading && (
          <div className="rounded-2xl border border-border-hairline bg-surface p-8 text-center flex flex-col items-center gap-2">
            <span
              className="material-symbols-outlined text-[28px] text-primary animate-spin"
              aria-hidden="true"
            >
              progress_activity
            </span>
            <p className="text-xs font-bold text-on-surface">
              Mencocokkan kebutuhan Anda dengan katalog spot pNongki!...
            </p>
          </div>
        )}

        {!isLoading && result && (
          <div className="flex flex-col gap-3 pt-2 border-t border-border-hairline">
            <div className="rounded-2xl border border-primary/30 bg-primary-container/25 p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-inverse-surface text-primary-container text-[10px] font-extrabold uppercase tracking-wider">
                  {result.meta?.source === 'gemini'
                    ? 'Asisten AI'
                    : 'Pencarian Cerdas'}
                </span>
                {result.recommendations?.length > 0 && onShowOnMap && (
                  <button
                    type="button"
                    onClick={onShowOnMap}
                    className="min-h-8 px-3 rounded-full bg-surface-card border border-border-hairline hover:bg-primary-container text-on-surface text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">
                      map
                    </span>
                    <span>Sorot di Peta</span>
                  </button>
                )}
              </div>
              <p className="text-xs font-semibold text-on-surface leading-relaxed">
                {result.summary}
              </p>
            </div>

            {result.recommendations?.length === 0 ? (
              <p className="text-xs text-charcoal-subtle text-center py-4">
                Belum ada spot yang cocok dengan deskripsi tersebut. Coba perluas preferensi atau lokasi Anda.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {result.recommendations.map((rec) => {
                  const place = rec.place;
                  const img = place.cover_image_url || place.imageUrl || FALLBACK_AI_IMAGE;
                  return (
                    <article
                      key={rec.placeId}
                      className="rounded-2xl border border-border-hairline bg-surface-card p-3 flex flex-col sm:flex-row gap-3 shadow-2xs"
                    >
                      <img
                        src={img}
                        alt={place.name}
                        width="80"
                        height="80"
                        loading="lazy"
                        className="w-full sm:w-20 h-32 sm:h-20 rounded-xl object-cover bg-surface-container shrink-0"
                        onError={(e) => {
                          if (e.currentTarget.src !== FALLBACK_AI_IMAGE) {
                            e.currentTarget.src = FALLBACK_AI_IMAGE;
                          }
                        }}
                      />

                      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold text-on-surface truncate">
                              {place.name}
                            </h3>
                            <p className="text-[11px] text-charcoal-subtle truncate">
                              {place.category} · {place.city}
                              {typeof place.distanceKm === 'number'
                                ? ` · ${place.distanceKm.toFixed(1)} km`
                                : ''}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-fixed text-[11px] font-extrabold shrink-0">
                            {rec.matchScore}% Cocok
                          </span>
                        </div>

                        <p className="text-xs text-on-surface leading-relaxed">{rec.reason}</p>

                        <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                          <div className="flex flex-wrap gap-1">
                            {(rec.matchedHighlights || []).slice(0, 3).map((tag, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-md bg-surface text-[10px] font-bold text-charcoal-subtle border border-border-hairline"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => onSelectPlace?.(place)}
                            className="min-h-9 px-3.5 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold inline-flex items-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          >
                            <span>Lihat Detail</span>
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                              arrow_forward
                            </span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExploreAiModal({
  isOpen,
  onClose,
  isDesktop = true,
  userLocation,
  initialResult = null,
  onResultReady,
  onSelectPlace,
  onShowOnMap,
}) {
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
          userLocation={userLocation}
          initialResult={initialResult}
          onResultReady={onResultReady}
          onSelectPlace={(place) => {
            dialogRef.current?.close();
            onSelectPlace?.(place);
          }}
          onShowOnMap={() => {
            dialogRef.current?.close();
            onShowOnMap?.();
          }}
          onRequestClose={() => dialogRef.current?.close()}
        />
      )}
    </dialog>
  );
}
