import React, { useEffect, useId, useRef, useState } from 'react';
import { api } from '../../lib/api';

const RECOMMENDATION_STYLES = {
  APPROVE: {
    label: 'Layak Disetujui',
    className: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  },
  REVIEW_MANUAL: {
    label: 'Perlu Cek Manual',
    className: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  REJECT: {
    label: 'Disarankan Ditolak',
    className: 'bg-rose-50 text-rose-900 border-rose-200',
  },
};

const SEVERITY_STYLES = {
  HIGH: {
    label: 'Tinggi',
    className: 'bg-rose-50 text-rose-900 border-rose-200',
  },
  MEDIUM: {
    label: 'Sedang',
    className: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  LOW: {
    label: 'Ringan',
    className: 'bg-surface-container-low text-on-surface border-border-hairline',
  },
};

function formatStatusLabel(status) {
  const clean = String(status || '').toLowerCase();
  if (clean === 'approved') return 'Tayang';
  if (clean === 'pending') return 'Menunggu';
  if (clean === 'rejected') return 'Ditolak';
  return status || 'Tercatat';
}

function getScoreFillColor(score) {
  if (score >= 75) return '#4E9A51';
  if (score >= 50) return '#9a6700';
  return '#ba1a1a';
}

export default function AdminAiAuditPanel({ placeId, mode = 'place', onApplyNote }) {
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const abortRef = useRef(null);
  const headingId = useId();
  const scoreMeterId = useId();

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const runAudit = async () => {
    if (!placeId || isLoading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorMsg('');
    setStatusMessage('Memeriksa kelengkapan data, teks pengajuan, dan potensi duplikat...');

    try {
      const data = await api.assistAdminAuditWithAi({
        placeId,
        mode,
        signal: controller.signal,
      });
      setResult(data);
      const recLabel =
        RECOMMENDATION_STYLES[data?.recommendation]?.label || 'Perlu Cek Manual';
      setStatusMessage(
        `Pemeriksaan selesai. Rekomendasi: ${recLabel}, skor kelengkapan ${data?.qualityScore ?? 0} dari 100.`,
      );
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setErrorMsg(
        err?.message || 'Gagal menjalankan pemeriksaan audit AI. Silakan coba lagi.',
      );
      setStatusMessage('');
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsLoading(false);
    }
  };

  const recMeta =
    RECOMMENDATION_STYLES[result?.recommendation] || RECOMMENDATION_STYLES.REVIEW_MANUAL;
  const qualityScore = Math.min(100, Math.max(0, Number(result?.qualityScore) || 0));
  const flags = Array.isArray(result?.flags) ? result.flags : [];
  const duplicates = Array.isArray(result?.duplicates) ? result.duplicates : [];
  const strengths = Array.isArray(result?.strengths) ? result.strengths : [];

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-2xl border border-border-hairline bg-surface-container-low/50 p-4 sm:p-5 flex flex-col gap-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 id={headingId} className="text-sm font-extrabold text-on-surface">
            Asisten Audit &amp; Moderasi
          </h3>
          <p className="text-xs text-charcoal-subtle mt-0.5 leading-relaxed">
            {mode === 'partnership'
              ? 'Periksa kelengkapan berkas PIC, bukti usaha, dan potensi duplikat dari database.'
              : 'Periksa kelengkapan data, potensi teks percobaan/spam, dan duplikat di database.'}
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading || !placeId}
          onClick={runAudit}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-primary-container hover:bg-accent-hover text-on-primary-fixed text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-55 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
        >
          <span
            className={`material-symbols-outlined text-[16px] ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          >
            {isLoading ? 'progress_activity' : result ? 'refresh' : 'fact_check'}
          </span>
          <span>
            {isLoading
              ? 'Memeriksa...'
              : result
                ? 'Periksa Ulang'
                : 'Jalankan Audit AI'}
          </span>
        </button>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {statusMessage}
      </p>

      {isLoading && !result && (
        <div className="rounded-xl border border-border-hairline bg-surface-card p-5 flex items-center gap-3 text-xs text-charcoal-subtle">
          <span
            className="material-symbols-outlined text-[20px] text-primary animate-spin shrink-0"
            aria-hidden="true"
          >
            progress_activity
          </span>
          <span>
            Mengevaluasi kelengkapan data, risiko konten, dan perbandingan duplikat...
          </span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2">
            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
              error
            </span>
            <span className="font-semibold leading-relaxed">{errorMsg}</span>
          </div>
          <button
            type="button"
            disabled={isLoading}
            onClick={runAudit}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-rose-300 bg-surface-card hover:bg-rose-100 text-rose-900 text-xs font-bold shrink-0 self-start sm:self-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-900"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!isLoading && !errorMsg && !result && (
        <div className="rounded-xl border border-dashed border-outline-variant bg-surface-card px-4 py-4 text-xs text-charcoal-subtle leading-relaxed">
          Belum ada hasil pemeriksaan untuk pengajuan ini. Klik{' '}
          <strong className="text-on-surface">Jalankan Audit AI</strong> untuk mendapatkan skor kelengkapan, daftar temuan, dan draf catatan moderasi.
        </div>
      )}

      {result && (
        <div className="rounded-xl border border-border-hairline bg-surface-card p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-hairline">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${recMeta.className}`}
              >
                {recMeta.label}
              </span>
              <span className="text-[11px] font-semibold text-charcoal-subtle">
                {result.meta?.source === 'gemini' ? 'Analisis AI' : 'Pemeriksaan Otomatis'}
              </span>
            </div>
            <span className="text-xs font-bold text-on-surface tabular-nums">
              Skor Kelengkapan: {qualityScore}/100
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={scoreMeterId} className="sr-only">
              Skor kelengkapan data pengajuan
            </label>
            <progress
              id={scoreMeterId}
              max={100}
              value={qualityScore}
              className="audit-score-meter w-full"
              style={{ '--progress-bar-fill': getScoreFillColor(qualityScore) }}
            />
            <p className="text-xs sm:text-sm text-on-surface leading-relaxed">
              {result.summary}
            </p>
            {result.meta?.fallbackReason && (
              <p className="text-[11px] text-charcoal-subtle">
                {result.meta.fallbackReason}
              </p>
            )}
          </div>

          {duplicates.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 flex flex-col gap-2">
              <p className="text-xs font-bold text-amber-900">
                Potensi Duplikat Terdeteksi ({duplicates.length})
              </p>
              <ul className="space-y-2 text-xs text-amber-900">
                {duplicates.map((dup) => (
                  <li
                    key={dup.placeId}
                    className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 border-b border-amber-200/80 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <span className="font-bold">{dup.name}</span>
                      <span className="text-amber-900/85"> ({dup.city})</span>
                      <p className="text-[11px] text-amber-900/90 mt-0.5">
                        {dup.reason}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold shrink-0 tabular-nums">
                      {formatStatusLabel(dup.status)}
                      {dup.distanceKm !== null ? ` • ${dup.distanceKm.toFixed(2)} km` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {flags.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold text-on-surface">
                Catatan Pemeriksaan ({flags.length})
              </p>
              <ul className="space-y-2">
                {flags.map((flag, idx) => {
                  const sev = SEVERITY_STYLES[flag.severity] || SEVERITY_STYLES.MEDIUM;
                  return (
                    <li
                      key={`${flag.code}-${idx}`}
                      className="flex flex-col sm:flex-row sm:items-start gap-2 rounded-lg border border-border-hairline bg-surface-container-low/55 px-3 py-2.5 text-xs"
                    >
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-bold shrink-0 self-start ${sev.className}`}
                      >
                        {sev.label}
                      </span>
                      <span className="text-on-surface leading-relaxed">
                        {flag.message}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {strengths.length > 0 && (
            <details className="rounded-lg border border-border-hairline bg-surface-container-low/40 px-3.5 py-2.5 text-xs">
              <summary className="font-bold text-on-surface cursor-pointer select-none min-h-[28px] flex items-center">
                Poin data yang sudah baik ({strengths.length})
              </summary>
              <ul className="mt-2.5 space-y-1.5 text-on-surface leading-relaxed list-disc pl-5">
                {strengths.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </details>
          )}

          {result.suggestedNote && (
            <div className="rounded-xl border border-outline-variant bg-surface-container-low/45 p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-on-surface">
                  Draf Catatan untuk Pengaju
                </span>
                <span className="text-[11px] text-charcoal-subtle tabular-nums">
                  {result.suggestedNote.length}/500
                </span>
              </div>
              <p className="text-xs text-on-surface leading-relaxed whitespace-pre-line">
                {result.suggestedNote}
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onApplyNote?.(result.suggestedNote)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-inverse-surface hover:bg-black text-inverse-on-surface text-xs font-bold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-surface"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    edit_note
                  </span>
                  <span>Pakai Catatan Ini</span>
                </button>
              </div>
            </div>
          )}

          <p className="text-[11px] text-charcoal-subtle">
            Rekomendasi awal untuk membantu pemeriksaan. Keputusan akhir tetap ditentukan oleh Admin.
          </p>
        </div>
      )}
    </section>
  );
}
