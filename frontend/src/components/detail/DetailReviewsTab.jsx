import React, { useId, useState } from 'react';
import { RATING_LABELS } from './detailData';

function formatReviewDate(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

export default function DetailReviewsTab({
  currentUser = null,
  onNavigate,
  reviews = [],
  filteredReviews = [],
  reviewsLoading = false,
  reviewsError = null,
  onRetryReviews,
  selectedStarFilter,
  setSelectedStarFilter,
  handleReviewSubmit,
  userRating,
  setUserRating,
  reviewInputText,
  setReviewInputText,
  reviewSubmitting = false,
  reviewFormError = '',
  myReview,
  editingMyReview,
  setEditingMyReview,
  editReviewScore = 5,
  setEditReviewScore,
  editReviewText,
  setEditReviewText,
  handleDeleteMyReview,
  handleSaveEditReview,
}) {
  const [fieldTouched, setFieldTouched] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const textareaId = useId();
  const errorId = useId();

  const totalReviews = reviews.length;
  const avgRating =
    totalReviews > 0
      ? (
          reviews.reduce((acc, r) => acc + (Number(r.rating || r.score) || 5), 0) /
          totalReviews
        ).toFixed(1)
      : '0.0';

  const star5Count = reviews.filter((r) => Math.round(Number(r.rating || r.score)) === 5).length;
  const star4Count = reviews.filter((r) => Math.round(Number(r.rating || r.score)) === 4).length;
  const star3Count = reviews.filter((r) => Math.round(Number(r.rating || r.score)) <= 3).length;

  const clientValidationError =
    fieldTouched && reviewInputText.trim().length < 3
      ? 'Teks ulasan minimal 3 karakter.'
      : '';
  const visibleFormError = reviewFormError || clientValidationError;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 flex flex-col gap-6">
        <div className="bg-surface-card rounded-2xl md:rounded-3xl p-6 md:p-8 shadow-xs border border-border-hairline flex flex-col md:flex-row items-center gap-6">
          <div className="flex flex-col items-center justify-center text-center p-5 bg-surface-container-low rounded-2xl w-full md:w-48 shrink-0 border border-border-hairline">
            <span className="text-5xl font-extrabold text-on-surface leading-none">{avgRating}</span>
            <div className="flex items-center gap-0.5 my-2 text-primary" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((starNum) => {
                const numAvg = Number(avgRating) || 0;
                const isFilled = numAvg >= starNum;
                const isHalf = !isFilled && numAvg >= starNum - 0.5;
                return (
                  <span
                    key={starNum}
                    className={`material-symbols-outlined text-[18px] ${
                      isFilled || isHalf ? 'fill-1' : ''
                    }`}
                  >
                    {isFilled ? 'star' : isHalf ? 'star_half' : 'star'}
                  </span>
                );
              })}
            </div>
            <span className="text-xs text-charcoal-subtle">
              {totalReviews > 0
                ? `Berdasarkan ${totalReviews} ulasan`
                : 'Belum ada ulasan'}
            </span>
          </div>

          <div className="flex-1 w-full space-y-2">
            {[5, 4, 3, 2, 1].map((s) => {
              const count = reviews.filter((r) => Math.round(Number(r.rating || r.score)) === s).length;
              const pct = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
              return (
                <div key={s} className="flex items-center gap-3">
                  <span className="w-14 text-xs font-semibold text-on-surface flex items-center gap-1">
                    <span>{s}</span>
                    <span className="material-symbols-outlined text-[13px] text-primary fill-1" aria-hidden="true">star</span>
                  </span>
                  <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-8 text-xs font-bold text-right text-charcoal-subtle">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar flex-wrap">
          {[
            { key: 'all', label: 'Semua', count: totalReviews, star: false },
            { key: '5', label: '5 Bintang', count: star5Count, star: true },
            { key: '4', label: '4 Bintang', count: star4Count, star: true },
            { key: '3', label: '3 Bintang & Kurang', count: star3Count, star: true },
          ].map((btn) => {
            const active = selectedStarFilter === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => setSelectedStarFilter(btn.key)}
                aria-pressed={active}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  active
                    ? 'bg-inverse-surface text-inverse-on-surface font-bold'
                    : 'bg-surface-card hover:bg-surface-container border border-border-hairline text-on-surface'
                }`}
              >
                {btn.star && (
                  <span className="material-symbols-outlined text-[14px] text-primary fill-1" aria-hidden="true">star</span>
                )}
                <span>{btn.label}</span>
                <span className="text-[11px] opacity-80">({btn.count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-4">
          {reviewsLoading ? (
            <div className="space-y-4" aria-label="Memuat daftar ulasan">
              {[1, 2].map((skeleton) => (
                <div
                  key={skeleton}
                  className="bg-surface-card rounded-2xl p-6 border border-border-hairline animate-pulse space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-container-high" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-32 bg-surface-container-high rounded" />
                      <div className="h-3 w-48 bg-surface-container rounded" />
                    </div>
                  </div>
                  <div className="h-12 bg-surface-container rounded-xl" />
                </div>
              ))}
            </div>
          ) : reviewsError ? (
            <div className="bg-surface-card rounded-2xl p-8 text-center border border-border-hairline flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-[32px] text-error" aria-hidden="true">error_outline</span>
              <p className="text-sm font-bold text-on-surface">Gagal Memuat Ulasan</p>
              <p className="text-xs text-charcoal-subtle max-w-sm">{reviewsError}</p>
              {onRetryReviews && (
                <button
                  type="button"
                  onClick={onRetryReviews}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface text-xs font-bold hover:bg-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Muat Ulang Ulasan
                </button>
              )}
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="bg-surface-card rounded-2xl p-10 text-center border border-dashed border-border-hairline flex flex-col items-center justify-center">
              <span className="material-symbols-outlined text-[36px] text-charcoal-subtle mb-2" aria-hidden="true">rate_review</span>
              <p className="text-sm font-bold text-on-surface">Belum Ada Ulasan</p>
              <p className="text-xs text-charcoal-subtle mt-1">
                {selectedStarFilter === 'all'
                  ? 'Jadilah yang pertama menuliskan ulasan untuk tempat ini.'
                  : 'Belum ada ulasan pada filter bintang yang dipilih.'}
              </p>
            </div>
          ) : (
            filteredReviews.map((rev) => {
              const revScore = Number(rev.score ?? rev.rating) || 5;
              const dateLabel = formatReviewDate(rev.createdAt);
              return (
                <article
                  key={rev.id}
                  className="bg-surface-card rounded-2xl p-5 md:p-6 shadow-xs border border-border-hairline flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {rev.avatarUrl ? (
                        <img
                          src={rev.avatarUrl}
                          alt={rev.author}
                          width={40}
                          height={40}
                          loading="lazy"
                          decoding="async"
                          className="w-10 h-10 rounded-full object-cover border border-border-hairline shrink-0"
                        />
                      ) : (
                        <div
                          className="w-10 h-10 rounded-full bg-primary-container text-on-primary-fixed font-bold flex items-center justify-center text-sm shrink-0"
                          aria-hidden="true"
                        >
                          {rev.initials || 'M'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-on-surface truncate">{rev.author}</h4>
                        <span className="text-xs text-charcoal-subtle block truncate">
                          {rev.campus || rev.role || 'Mahasiswa Pengguna pNongki'}
                          {dateLabel ? ` | ${dateLabel}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 text-primary shrink-0" aria-label={`Rating ${revScore} dari 5 bintang`}>
                      {[1, 2, 3, 4, 5].map((idx) => (
                        <span
                          key={idx}
                          className={`material-symbols-outlined text-[16px] ${
                            idx <= revScore ? 'fill-1 text-primary' : 'text-outline-variant'
                          }`}
                          aria-hidden="true"
                        >
                          star
                        </span>
                      ))}
                      <span className="text-xs font-bold text-on-surface ml-1">{revScore.toFixed(1)}</span>
                    </div>
                  </div>

                  <p className="text-sm text-on-surface leading-relaxed">{rev.reviewText || rev.text}</p>

                  {rev.ownerReply && (
                    <div className="bg-surface-container-low rounded-xl p-3.5 border border-border-hairline flex flex-col gap-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">storefront</span>
                        <span>Balasan Pengelola Tempat</span>
                      </div>
                      <p className="text-xs text-on-surface leading-relaxed">{rev.ownerReply}</p>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-36">
        {!currentUser ? (
          <div
            id="detail-review-form"
            className="bg-surface-card rounded-2xl md:rounded-3xl p-6 md:p-8 shadow-xs border border-border-hairline flex flex-col gap-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary-container text-on-primary-fixed flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">rate_review</span>
              </div>
              <div>
                <h2 className="font-bold text-xl text-on-surface">Tulis Ulasan</h2>
                <p className="text-xs font-semibold text-primary">Dapatkan +20 XP & +20 Poin Hadiah</p>
              </div>
            </div>
            <p className="text-xs text-charcoal-subtle leading-relaxed">
              Masuk dengan akun pNongki kamu untuk membagikan pengalaman nugas serta memperoleh +20 XP dan +20 Poin Hadiah.
            </p>
            <button
              type="button"
              onClick={() =>
                onNavigate?.('login', {
                  notice: 'Silakan masuk terlebih dahulu untuk menulis ulasan.',
                })
              }
              className="min-h-[44px] w-full px-5 py-2.5 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black text-sm font-bold transition-all shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Masuk untuk Menulis Ulasan
            </button>
          </div>
        ) : (
          <form
            id="detail-review-form"
            onSubmit={(e) => {
              if (reviewInputText.trim().length < 3) {
                setFieldTouched(true);
              } else {
                setFieldTouched(false);
              }
              handleReviewSubmit(e);
            }}
            className="bg-surface-card rounded-2xl md:rounded-3xl p-6 md:p-8 shadow-xs border border-border-hairline flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1 pb-2 border-b border-border-hairline">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-primary-container text-on-primary-fixed flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">rate_review</span>
                  </div>
                  <h2 className="font-bold text-xl text-on-surface">
                    {myReview ? 'Perbarui Ulasan' : 'Tulis Ulasan'}
                  </h2>
                </div>
                {!myReview && (
                  <span className="px-2.5 py-1 rounded-full bg-primary-container text-on-primary-fixed text-[11px] font-bold">
                    +20 XP & +20 Poin
                  </span>
                )}
              </div>
              <p className="text-xs text-charcoal-subtle">
                Bagikan pengalaman jujur tentang WiFi, colokan, suasana, atau menu tempat ini.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span id="rating-picker-label" className="text-xs font-semibold text-on-surface">
                Beri Skor Tempat Ini:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="radiogroup"
                  aria-labelledby="rating-picker-label"
                  className="flex items-center gap-1"
                >
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      role="radio"
                      aria-checked={userRating === starVal}
                      aria-label={`${starVal} Bintang`}
                      onClick={() => setUserRating(starVal)}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-surface-container transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span
                        className={`material-symbols-outlined text-[26px] ${
                          starVal <= userRating ? 'text-primary fill-1' : 'text-outline-variant'
                        }`}
                        aria-hidden="true"
                      >
                        star
                      </span>
                    </button>
                  ))}
                </div>
                <span className="text-xs text-primary font-bold">
                  {RATING_LABELS[userRating - 1]}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={textareaId} className="text-xs font-semibold text-on-surface">
                Cerita Pengalaman Kamu (minimal 3 karakter)
              </label>
              <textarea
                id={textareaId}
                rows={3}
                required
                minLength={3}
                maxLength={1000}
                value={reviewInputText}
                aria-invalid={visibleFormError ? 'true' : 'false'}
                aria-describedby={visibleFormError ? errorId : undefined}
                onBlur={() => setFieldTouched(true)}
                onChange={(e) => setReviewInputText(e.target.value)}
                placeholder="Ceritakan fasilitas, colokan, kecepatan internet, atau menu favorit kamu..."
                className="pnongki-field w-full p-3.5 rounded-xl bg-surface-container-low focus:bg-surface-card focus:outline-none focus:ring-1 focus:ring-on-surface text-on-surface text-sm transition-all resize-none placeholder:text-charcoal-subtle border border-border-hairline"
              />
              <div
                id={errorId}
                className={`${
                  visibleFormError ? 'flex' : 'hidden'
                } pnongki-field-error items-center gap-1.5 text-xs font-medium text-error`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">error</span>
                <span>{visibleFormError || 'Teks ulasan minimal 3 karakter.'}</span>
              </div>
            </div>

            <div role="status" aria-live="polite" className="sr-only">
              {visibleFormError}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <span className="text-[11px] text-charcoal-subtle">
                {myReview ? 'Mengirim ulang akan memperbarui ulasan Anda.' : 'Ulasan pertama memberi +20 XP & +20 Poin.'}
              </span>
              <button
                type="submit"
                disabled={reviewSubmitting}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-inverse-surface text-inverse-on-surface hover:bg-black text-sm font-bold transition-all shadow-xs shrink-0 cursor-pointer active:scale-95 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {reviewSubmitting ? 'Menyimpan...' : myReview ? 'Perbarui Ulasan' : 'Kirim Ulasan'}
              </button>
            </div>
          </form>
        )}

        {myReview && (
          <div className="bg-surface-card rounded-2xl md:rounded-3xl p-6 shadow-xs border border-border-hairline flex flex-col gap-3">
            <div className="flex items-center justify-between pb-1 border-b border-border-hairline">
              <div className="flex items-center gap-1.5 text-on-surface font-bold text-base">
                <span>Ulasan Saya</span>
              </div>
            </div>

            <div className="flex items-start justify-between pt-1">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-fixed font-bold flex items-center justify-center text-sm shrink-0">
                  {myReview.initials || 'S'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-sm font-bold text-on-surface truncate">{myReview.author}</h4>
                    <span className="text-primary text-xs font-bold shrink-0">(Kamu)</span>
                  </div>
                  <span className="text-xs text-charcoal-subtle block truncate">{myReview.campus || myReview.role}</span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditReviewScore(Number(myReview.score || myReview.rating || 5));
                    setEditReviewText(myReview.reviewText || myReview.text || '');
                    setEditingMyReview(true);
                    setConfirmingDelete(false);
                  }}
                  aria-label="Sunting ulasan saya"
                  className="min-w-[40px] min-h-[40px] p-1.5 rounded-lg hover:bg-surface-container text-charcoal-subtle hover:text-on-surface transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  title="Sunting Ulasan"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingDelete((prev) => !prev);
                    setEditingMyReview(false);
                  }}
                  aria-label="Hapus ulasan saya"
                  className="min-w-[40px] min-h-[40px] p-1.5 rounded-lg hover:bg-red-50 text-error transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  title="Hapus Ulasan"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
                </button>
              </div>
            </div>

            {confirmingDelete && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-error">Hapus ulasan Anda?</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="min-h-[36px] px-3 py-1 rounded-lg bg-white text-on-surface text-xs font-semibold border border-border-hairline"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={reviewSubmitting}
                    onClick={async () => {
                      await handleDeleteMyReview();
                      setConfirmingDelete(false);
                    }}
                    className="min-h-[36px] px-3 py-1 rounded-lg bg-error text-white text-xs font-bold disabled:opacity-60"
                  >
                    Ya, Hapus
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center gap-0.5 text-primary">
              {[1, 2, 3, 4, 5].map((starVal) => {
                const activeScore = editingMyReview
                  ? editReviewScore
                  : Number(myReview.score || myReview.rating || 5);
                return editingMyReview ? (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setEditReviewScore?.(starVal)}
                    aria-label={`Ubah skor menjadi ${starVal} bintang`}
                    className="p-0.5 cursor-pointer"
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] ${
                        starVal <= activeScore ? 'text-primary fill-1' : 'text-outline-variant'
                      }`}
                      aria-hidden="true"
                    >
                      star
                    </span>
                  </button>
                ) : (
                  <span
                    key={starVal}
                    className={`material-symbols-outlined text-[16px] ${
                      starVal <= activeScore ? 'text-primary fill-1' : 'text-outline-variant'
                    }`}
                    aria-hidden="true"
                  >
                    star
                  </span>
                );
              })}
              <span className="text-xs font-bold text-on-surface ml-1">
                {Number(
                  editingMyReview ? editReviewScore : myReview.score || myReview.rating || 5,
                ).toFixed(1)}
              </span>
            </div>

            {editingMyReview ? (
              <div className="flex flex-col gap-2 pt-1">
                <label htmlFor={`${textareaId}-edit`} className="text-xs font-semibold text-on-surface">
                  Ubah Teks Ulasan
                </label>
                <textarea
                  id={`${textareaId}-edit`}
                  rows={3}
                  minLength={3}
                  maxLength={1000}
                  value={editReviewText}
                  onChange={(e) => setEditReviewText(e.target.value)}
                  className="w-full p-3 rounded-xl bg-surface-container-low text-xs border border-border-hairline focus:outline-none focus:ring-1 focus:ring-on-surface"
                />
                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setEditingMyReview(false)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-charcoal-subtle hover:bg-surface-container cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={reviewSubmitting}
                    onClick={handleSaveEditReview}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold bg-inverse-surface text-inverse-on-surface cursor-pointer disabled:opacity-60"
                  >
                    {reviewSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-on-surface leading-relaxed">
                {myReview.reviewText || myReview.text}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
