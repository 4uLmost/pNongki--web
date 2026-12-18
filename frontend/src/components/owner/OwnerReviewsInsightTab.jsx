import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api';

const SENTIMENT_BADGES = {
  POSITIF: {
    label: 'Sentimen Positif',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  CAMPURAN: {
    label: 'Sentimen Campuran',
    className: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  NEGATIF: {
    label: 'Perlu Perhatian',
    className: 'bg-red-50 text-red-800 border-red-200',
  },
  NETRAL: {
    label: 'Menunggu Ulasan',
    className: 'bg-surface-container-low text-on-surface border-border-hairline',
  },
};

const REPLY_FILTERS = [
  { id: 'ALL', label: 'Semua' },
  { id: 'UNREPLIED', label: 'Belum Dibalas' },
  { id: 'REPLIED', label: 'Sudah Dibalas' },
];

function formatDateTimeId(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export default function OwnerReviewsInsightTab({
  currentPlace,
  reviews = [],
  isLoadingReviews = false,
  reviewsError = null,
  onReloadReviews,
  onReviewReplied,
  insight = null,
  isLoadingInsight = false,
  insightError = null,
  cooldownRemainingSec = 0,
  onRequestInsight,
  showToast,
}) {
  const [replyFilter, setReplyFilter] = useState('ALL');
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyError, setReplyError] = useState('');
  const [replyTouched, setReplyTouched] = useState(false);
  const [submittingReviewId, setSubmittingReviewId] = useState(null);

  const insightHeadingId = useId();
  const reviewsHeadingId = useId();
  const replyTextareaId = useId();
  const replyErrorId = useId();
  const replyTextareaRef = useRef(null);

  useEffect(() => {
    if (editingReviewId) {
      replyTextareaRef.current?.focus();
    }
  }, [editingReviewId]);

  const counts = useMemo(() => {
    const replied = reviews.filter((r) => Boolean(r.ownerReply && String(r.ownerReply).trim())).length;
    return {
      total: reviews.length,
      replied,
      unreplied: Math.max(0, reviews.length - replied),
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (replyFilter === 'REPLIED') {
      return reviews.filter((r) => Boolean(r.ownerReply && String(r.ownerReply).trim()));
    }
    if (replyFilter === 'UNREPLIED') {
      return reviews.filter((r) => !r.ownerReply || !String(r.ownerReply).trim());
    }
    return reviews;
  }, [reviews, replyFilter]);

  const validateReplyText = (text) => {
    const clean = String(text || '').trim();
    if (!clean) return 'Tulis balasan resmi terlebih dahulu.';
    if (clean.length < 3) return 'Balasan minimal 3 karakter.';
    if (clean.length > 1000) return 'Balasan maksimal 1000 karakter.';
    return '';
  };

  const handleOpenReplyForm = (review) => {
    setEditingReviewId(review.id);
    setReplyDraft(review.ownerReply || '');
    setReplyError('');
    setReplyTouched(false);
  };

  const handleCancelReplyForm = () => {
    setEditingReviewId(null);
    setReplyDraft('');
    setReplyError('');
    setReplyTouched(false);
  };

  const handleReplySubmit = async (e, reviewId) => {
    e.preventDefault();
    setReplyTouched(true);
    const validationErr = validateReplyText(replyDraft);
    if (validationErr) {
      setReplyError(validationErr);
      replyTextareaRef.current?.focus();
      return;
    }

    setSubmittingReviewId(reviewId);
    setReplyError('');
    try {
      const updated = await api.replyToReview(
        currentPlace.id,
        reviewId,
        replyDraft.trim(),
      );
      onReviewReplied?.(updated);
      handleCancelReplyForm();
      showToast('Balasan resmi pengelola tersimpan di database.');
    } catch (err) {
      const msg = err?.message || 'Gagal menyimpan balasan ulasan.';
      setReplyError(msg);
      showToast(msg);
    } finally {
      setSubmittingReviewId(null);
    }
  };

  const sentimentKey = String(insight?.overallSentiment || 'NETRAL').toUpperCase();
  const sentimentBadge = SENTIMENT_BADGES[sentimentKey] || SENTIMENT_BADGES.NETRAL;
  const isRefreshBlocked = cooldownRemainingSec > 0;

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby={insightHeadingId}
        className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2
              id={insightHeadingId}
              className="font-bold text-base sm:text-lg text-on-surface"
            >
              AI Review Insight
            </h2>
            <p className="text-xs text-charcoal-subtle mt-0.5">
              Ringkasan kekuatan, keluhan, dan saran aksi dari maksimal 30 ulasan terbaru {currentPlace?.name || 'tempat Anda'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {isRefreshBlocked && (
              <span
                className="px-2.5 py-1 rounded-lg bg-surface-container-low border border-border-hairline text-[11px] font-semibold text-charcoal-subtle tabular-nums"
                aria-live="polite"
              >
                Jeda aman: {cooldownRemainingSec}d
              </span>
            )}
            <button
              type="button"
              disabled={isLoadingInsight || isRefreshBlocked}
              onClick={() => onRequestInsight?.({ forceRefresh: Boolean(insight) })}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-primary-container text-on-primary-fixed hover:bg-accent-hover disabled:opacity-55 text-xs font-bold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span
                className={`material-symbols-outlined text-[16px] ${isLoadingInsight ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                {isLoadingInsight ? 'progress_activity' : 'refresh'}
              </span>
              <span>
                {isLoadingInsight
                  ? 'Menganalisis...'
                  : insight
                    ? 'Perbarui Analisis'
                    : 'Analisis Ulasan AI'}
              </span>
            </button>
          </div>
        </div>

        {isLoadingInsight && !insight ? (
          <div className="py-10 text-center rounded-2xl bg-surface-container-low border border-border-hairline" role="status" aria-live="polite">
            <span className="material-symbols-outlined text-[28px] text-primary animate-spin" aria-hidden="true">
              progress_activity
            </span>
            <p className="text-xs font-semibold text-charcoal-subtle mt-2">
              Memproses ringkasan ulasan pengunjung bersama Gemini AI...
            </p>
          </div>
        ) : insightError ? (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-red-50 border border-red-200 text-error flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                error
              </span>
              <span className="font-semibold">{insightError}</span>
            </div>
            <button
              type="button"
              disabled={isLoadingInsight}
              onClick={() => onRequestInsight?.({ forceRefresh: false })}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-surface-card border border-red-200 text-error font-bold self-start sm:self-auto shrink-0"
            >
              Coba Lagi
            </button>
          </div>
        ) : !insight ? (
          <div className="py-8 px-5 text-center rounded-2xl border border-dashed border-border-hairline bg-surface-container-low flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[28px] text-charcoal-subtle" aria-hidden="true">
              insights
            </span>
            <p className="text-xs font-bold text-on-surface">
              Ringkasan AI Review Insight siap dijalankan
            </p>
            <p className="text-[11px] text-charcoal-subtle max-w-md">
              Klik tombol di kanan atas untuk mendapatkan rangkuman sentimen dan saran perbaikan operasional.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-hairline">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-lg text-xs font-bold border inline-flex items-center ${sentimentBadge.className}`}
                >
                  <span>{sentimentBadge.label}</span>
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-surface-container-low border border-border-hairline text-[11px] font-semibold text-on-surface tabular-nums">
                  {insight.meta?.analyzedReviewCount ?? 0} Ulasan Dianalisis
                </span>
              </div>
              {insight.meta?.updatedAt && (
                <span className="text-[11px] text-charcoal-subtle">
                  Diperbarui {formatDateTimeId(insight.meta.updatedAt)}
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-on-surface leading-relaxed font-medium">
              {insight.summary}
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-surface-container-low border border-border-hairline flex flex-col gap-2.5">
                <h3 className="font-bold text-on-surface">
                  Keunggulan Utama
                </h3>
                {insight.strengths?.length > 0 ? (
                  <ul className="space-y-1.5 text-on-surface leading-relaxed">
                    {insight.strengths.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-primary font-bold" aria-hidden="true">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-charcoal-subtle">Belum ada sorotan keunggulan.</p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-surface-container-low border border-border-hairline flex flex-col gap-2.5">
                <h3 className="font-bold text-on-surface">
                  Area Peningkatan
                </h3>
                {insight.weaknesses?.length > 0 ? (
                  <ul className="space-y-1.5 text-on-surface leading-relaxed">
                    {insight.weaknesses.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-amber-700 font-bold" aria-hidden="true">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-charcoal-subtle">Tidak ada keluhan menonjol dari ulasan terbaru.</p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-surface-container-low border border-border-hairline flex flex-col gap-2.5">
                <h3 className="font-bold text-on-surface">
                  Rekomendasi Aksi
                </h3>
                {insight.actionItems?.length > 0 ? (
                  <ul className="space-y-1.5 text-on-surface leading-relaxed">
                    {insight.actionItems.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-primary font-bold" aria-hidden="true">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-charcoal-subtle">Belum ada rekomendasi tambahan.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      <section
        aria-labelledby={reviewsHeadingId}
        className="bg-surface-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-border-hairline flex flex-col gap-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 id={reviewsHeadingId} className="font-bold text-base sm:text-lg text-on-surface">
              Ulasan Pengunjung &amp; Balasan Resmi
            </h2>
            <p className="text-xs text-charcoal-subtle mt-0.5">
              Balasan Anda akan langsung tampil di halaman Detail Tempat untuk pengunjung berikutnya.
            </p>
          </div>
          <button
            type="button"
            disabled={isLoadingReviews}
            onClick={onReloadReviews}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-border-hairline bg-surface-card hover:border-on-surface text-xs font-bold text-on-surface inline-flex items-center gap-1.5 self-start sm:self-auto transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
            <span>Muat Ulang</span>
          </button>
        </div>

        <search
          aria-label="Filter status balasan ulasan"
          className="flex flex-wrap items-center gap-2"
        >
          {REPLY_FILTERS.map((opt) => {
            const count =
              opt.id === 'ALL'
                ? counts.total
                : opt.id === 'REPLIED'
                  ? counts.replied
                  : counts.unreplied;
            const isActive = replyFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setReplyFilter(opt.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  isActive
                    ? 'bg-inverse-surface text-inverse-on-surface border-inverse-surface'
                    : 'bg-surface-card text-on-surface border-border-hairline hover:border-on-surface'
                }`}
              >
                <span>{opt.label}</span>
                <span className="tabular-nums opacity-80">({count})</span>
              </button>
            );
          })}
        </search>

        {isLoadingReviews ? (
          <div className="py-12 text-center" role="status" aria-live="polite">
            <span className="material-symbols-outlined text-[28px] text-primary animate-spin" aria-hidden="true">
              progress_activity
            </span>
            <p className="text-xs font-semibold text-charcoal-subtle mt-2">
              Memuat daftar ulasan pengunjung...
            </p>
          </div>
        ) : reviewsError ? (
          <div
            role="alert"
            className="py-10 px-6 text-center bg-surface-container-low border border-dashed border-error/40 rounded-2xl flex flex-col items-center gap-3"
          >
            <p className="text-xs font-bold text-error">{reviewsError}</p>
            <button
              type="button"
              onClick={onReloadReviews}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-primary-container text-on-primary-fixed text-xs font-bold"
            >
              Coba Lagi
            </button>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="py-12 px-6 text-center border border-dashed border-border-hairline rounded-2xl bg-surface-container-low flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[30px] text-charcoal-subtle" aria-hidden="true">
              rate_review
            </span>
            <p className="text-xs font-bold text-on-surface">
              {reviews.length === 0
                ? 'Belum ada ulasan pengunjung untuk tempat ini.'
                : 'Tidak ada ulasan pada filter ini.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredReviews.map((rev) => {
              const isEditing = editingReviewId === rev.id;
              const isSubmitting = submittingReviewId === rev.id;
              const hasReply = Boolean(rev.ownerReply && String(rev.ownerReply).trim());
              const score = Number(rev.score ?? rev.rating) || 0;

              return (
                <article
                  key={rev.id}
                  className="p-4 sm:p-5 rounded-2xl bg-surface-container-low border border-border-hairline flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-sm text-on-surface truncate">
                          {rev.author || 'Mahasiswa'}
                        </h3>
                        <span className="px-2 py-0.5 rounded-md bg-surface-card border border-border-hairline text-[11px] font-bold text-on-surface inline-flex items-center gap-1 tabular-nums">
                          <span className="material-symbols-outlined text-[13px] text-primary" aria-hidden="true">
                            star
                          </span>
                          <span>{score.toFixed(1)}</span>
                        </span>
                        {!hasReply && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-300 text-[10px] font-bold">
                            Menunggu Balasan
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-charcoal-subtle mt-0.5">
                        {rev.campus || 'Pengguna pNongki!'}
                        {rev.visitWith ? ` · ${rev.visitWith}` : ''}
                        {rev.createdAt ? ` · ${formatDateTimeId(rev.createdAt)}` : ''}
                      </p>
                    </div>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => handleOpenReplyForm(rev)}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                          hasReply
                            ? 'bg-surface-card border border-border-hairline hover:border-on-surface text-on-surface'
                            : 'bg-inverse-surface hover:bg-black text-inverse-on-surface'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          {hasReply ? 'edit' : 'reply'}
                        </span>
                        <span>{hasReply ? 'Edit Balasan' : 'Balas Ulasan'}</span>
                      </button>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-on-surface leading-relaxed whitespace-pre-line">
                    {rev.reviewText || rev.text}
                  </p>

                  {hasReply && !isEditing && (
                    <div className="p-3.5 rounded-xl bg-surface-card border border-border-hairline flex flex-col gap-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-primary inline-flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                            storefront
                          </span>
                          <span>Balasan Resmi Pengelola</span>
                        </span>
                        {rev.ownerRepliedAt && (
                          <span className="text-charcoal-subtle">
                            {formatDateTimeId(rev.ownerRepliedAt)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-on-surface leading-relaxed whitespace-pre-line">
                        {rev.ownerReply}
                      </p>
                    </div>
                  )}

                  {isEditing && (
                    <form
                      noValidate
                      onSubmit={(e) => handleReplySubmit(e, rev.id)}
                      className="p-4 rounded-xl bg-surface-card border border-border-hairline flex flex-col gap-3"
                    >
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor={replyTextareaId}
                          className="text-xs font-bold text-on-surface"
                        >
                          Balasan Resmi Pengelola <span aria-hidden="true">*</span>
                        </label>
                        <textarea
                          ref={replyTextareaRef}
                          id={replyTextareaId}
                          name="ownerReply"
                          rows={3}
                          required
                          minLength={3}
                          maxLength={1000}
                          value={replyDraft}
                          aria-invalid={replyError ? 'true' : 'false'}
                          aria-describedby={replyError ? replyErrorId : undefined}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setReplyDraft(nextVal);
                            if (replyTouched || replyError) {
                              setReplyError(validateReplyText(nextVal));
                            }
                          }}
                          onBlur={() => {
                            setReplyTouched(true);
                            setReplyError(validateReplyText(replyDraft));
                          }}
                          placeholder="Tulis tanggapan resmi yang ramah dan solutif..."
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-base sm:text-xs text-on-surface bg-surface focus:outline-none focus:border-on-surface ${
                            replyError ? 'border-error bg-red-50/40' : 'border-border-hairline'
                          }`}
                        />
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          {replyError ? (
                            <p id={replyErrorId} className="text-error font-semibold">
                              {replyError}
                            </p>
                          ) : (
                            <span className="text-charcoal-subtle">
                              Minimal 3 karakter, maksimal 1000 karakter.
                            </span>
                          )}
                          <span className="text-charcoal-subtle tabular-nums shrink-0">
                            {replyDraft.length}/1000
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={handleCancelReplyForm}
                          className="min-h-[44px] px-4 py-2 rounded-xl border border-border-hairline bg-surface-card hover:border-on-surface text-xs font-bold text-on-surface disabled:opacity-50"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-primary-container text-on-primary-fixed hover:bg-accent-hover text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-55"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            send
                          </span>
                          <span>
                            {isSubmitting
                              ? 'Menyimpan...'
                              : hasReply
                                ? 'Simpan Perubahan'
                                : 'Kirim Balasan'}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
